/** Packing the release tarball and its doc gates 7 to 9 (spec 15.8). Imports only builtins and `markdown.ts`, because the smoke matrix runs without `bun install`. */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { linkSpans, tsBlocks } from '../docs/markdown.ts';

export const REPO_URL = 'https://github.com/atendev/pkdex';
export const MAX_README_BYTES = 60_000;
export const MAX_TARBALL_BYTES = 15_000_000;
export const WARN_TARBALL_BYTES = 12_000_000;
export const TOP_FILES = ['package.json', 'README.md', 'LICENSE', 'NOTICE', 'LICENSE-DATA', 'CHANGELOG.md'];
export const TOP_DIRS = ['dist', 'data'];
export const INDEXED_TYPES = ['abilities', 'battle-facilities', 'evolution-chains', 'formes', 'items', 'location-areas', 'locations', 'moves', 'pokedexes', 'shops', 'special', 'species'];

const isRelative = (target: string) => target !== '' && !target.startsWith('#') && !target.startsWith('//') && !/^[a-z][a-z0-9+.-]*:/i.test(target);

/** Points every relative link and image at the release tag (spec 15.6). `#anchor` links and absolute URLs stay. */
export function rewriteReadmeLinks(text: string, version: string): string {
  let out = text;
  for (const { start, end, line, target } of linkSpans(text).filter(l => isRelative(l.target)).reverse()) {
    const cut = target.search(/[?#]/);
    const path = posix.normalize(target.slice(0, cut < 0 ? target.length : cut).replace(/^\/+/, '') || '.');
    if (path === '..' || path.startsWith('../')) throw new Error(`README.md:${line}: link ${target} leaves the repository`);
    const url = `${REPO_URL}/blob/v${version}/${path === '.' || path === './' ? '' : path}${cut < 0 ? '' : target.slice(cut)}`;
    out = out.slice(0, start) + url + out.slice(end);
  }
  return out;
}

/** Gate 7: the packed README has no relative link and fits the size limit. */
export function readmeProblems(text: string): string[] {
  const problems = linkSpans(text).filter(l => isRelative(l.target)).map(l => `README.md:${l.line}: relative link ${l.target}`);
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes > MAX_README_BYTES) problems.push(`README.md is ${bytes} bytes, over the ${MAX_README_BYTES} limit`);
  return problems;
}

/** The size check on the real pack: `error` fails the release, `warn` only reports. */
export function tarballSizeFinding(bytes: number): { severity: 'error' | 'warn'; message: string } | undefined {
  if (bytes > MAX_TARBALL_BYTES) return { severity: 'error', message: `the tarball is ${bytes} bytes, over the ${MAX_TARBALL_BYTES} byte limit` };
  if (bytes > WARN_TARBALL_BYTES) return { severity: 'warn', message: `the tarball is ${bytes} bytes, above the ${WARN_TARBALL_BYTES} byte warning` };
  return undefined;
}

/** Gate 9: the tarball's top-level entries are exactly the expected ones, and `data/` holds its meta, manifest and indexes. */
export function entryProblems(entries: readonly string[]): string[] {
  const problems: string[] = [];
  const paths = new Set<string>();
  const top = new Map<string, boolean>();
  for (const entry of entries) {
    if (!entry.startsWith('package/')) { problems.push(`tarball entry ${entry} is outside package/`); continue; }
    const path = entry.slice('package/'.length);
    if (path === '') continue;
    paths.add(path);
    const slash = path.indexOf('/');
    const name = slash < 0 ? path : path.slice(0, slash);
    top.set(name, (top.get(name) ?? false) || slash >= 0);
  }
  for (const [name, isDir] of top) if (!(isDir ? TOP_DIRS : TOP_FILES).includes(name)) problems.push(`unexpected top-level entry ${name}${isDir ? '/' : ''}`);
  for (const name of TOP_FILES) if (!paths.has(name)) problems.push(`missing top-level file ${name}`);
  for (const name of TOP_DIRS) if (!top.get(name)) problems.push(`missing top-level directory ${name}/`);
  for (const file of ['meta.json', 'manifest.json', ...INDEXED_TYPES.map(t => `${t}/index.json`)]) if (!paths.has(`data/${file}`)) problems.push(`missing data/${file}`);
  return problems;
}

/** Gate 8: runs each runnable README `ts` block under Node inside `app`, where the tarball is installed. Output is not asserted. */
export function runReadmeBlocks(app: string, readme: string, timeout = 120_000): string[] {
  const blocks = tsBlocks(readme).filter(b => b.run);
  if (blocks.length === 0) return ['README.md has no runnable ts block'];
  const transpiler = new Bun.Transpiler({ loader: 'ts', target: 'node' });
  const problems: string[] = [];
  for (const { n, code } of blocks) {
    const file = `readme-L${n}.mjs`;
    try {
      writeFileSync(join(app, file), transpiler.transformSync(code));
    } catch (error) {
      problems.push(`README.md:${n}: ts block does not parse: ${error instanceof Error ? error.message : error}`);
      continue;
    }
    const r = spawnSync('node', [file], { cwd: app, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024 });
    if (r.status !== 0) problems.push(`README.md:${n}: ts block failed (${r.status ?? r.signal}):\n${(r.stderr || String(r.error ?? '')).trim().slice(-1500)}`);
  }
  return problems;
}

/** `npm pack` with the README links rewritten to the version's tag in the packed copy only. Returns the tarball path. */
export function packRelease(root: string, destination: string): string {
  const readme = join(root, 'README.md');
  const original = readFileSync(readme, 'utf8');
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string };
  const rewritten = rewriteReadmeLinks(original, version);
  try {
    writeFileSync(readme, rewritten);
    const r = spawnSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', destination], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
    if (r.status !== 0) throw new Error(`npm pack failed (${r.status}):\n${r.stderr.slice(-2000)}`);
    type Packed = { filename: string };
    const parsed = JSON.parse(r.stdout) as Packed[] | Record<string, Packed>;
    const packed = (Array.isArray(parsed) ? parsed : Object.values(parsed))[0];
    if (!packed) throw new Error('npm pack reported no package');
    return join(destination, packed.filename);
  } finally {
    writeFileSync(readme, original);
  }
}
