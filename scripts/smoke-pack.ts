import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { entryProblems, packRelease, readmeProblems, runReadmeBlocks } from './release/packed.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function run(cmd: string, args: string[], cwd: string): string {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=12000' } });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed (${r.status}):\n${r.stdout.slice(-2000)}${r.stderr.slice(-2000)}`);
  return r.stdout;
}

export interface SmokeResult { files: string[]; output: string }

function failOn(problems: string[]): void {
  if (problems.length > 0) throw new Error(`release gates failed:\n${problems.map(p => `  ${p}`).join('\n')}`);
}

/** Checks the tarball (doc gates 7 and 9), installs it into an empty project, runs the `node` entry against the packed `data/` and runs the README blocks (gate 8). Without `tarball` it builds and packs the package first. */
export function smokePack(tarballPath?: string): SmokeResult {
  const work = mkdtempSync(join(tmpdir(), 'pkdex-pack-'));
  try {
    const app = join(work, 'app');
    mkdirSync(app);
    let tarball: string;
    if (tarballPath) {
      tarball = resolve(tarballPath);
      if (!existsSync(tarball)) throw new Error(`tarball not found: ${tarball}`);
    } else {
      if (!existsSync(join(root, 'data', 'meta.json'))) throw new Error('data/ is not built, so run `bun run build` first');
      run('bun', ['run', 'compile'], root);
      const packs = join(work, 'packs');
      mkdirSync(packs);
      tarball = packRelease(root, packs);
    }
    const entries = run('tar', ['-tzf', tarball], root).split('\n').filter(Boolean);
    const files = entries.map(f => f.replace(/^package\//, ''));
    const readme = entries.includes('package/README.md') ? run('tar', ['-xzOf', tarball, 'package/README.md'], root) : '';
    failOn([...entryProblems(entries), ...readmeProblems(readme)]);
    writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'smoke', private: true, type: 'module' }));
    run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', tarball], app);
    writeFileSync(join(app, 'check.mjs'), `
import { createDex, isMissing, PkdexError } from 'pkdex';
import { readFile } from 'node:fs/promises';
const dex = createDex();
const species = await dex.species.get('pikachu');
const learnset = await dex.learnsets.get('pikachu');
const meta = await dex.meta();
const raw = JSON.parse(await readFile(new URL(import.meta.resolve('pkdex/data/meta.json')), 'utf8'));
if (species?.id !== 'pikachu' || !learnset || learnset.records.length === 0) throw new Error('pikachu did not load');
if (meta.dataVersion !== raw.dataVersion) throw new Error('meta mismatch');
if (!(new PkdexError('bad-argument', 'x') instanceof Error)) throw new Error('PkdexError is not exported');
const view = await dex.at('red-blue');
const forme = await view.formes.get('pikachu');
const later = await view.moves.get('dragon-dance');
const listed = await view.formes.list();
if (forme?.presence !== 'present' || 'history' in forme || !isMissing(forme.heldItems)) throw new Error('the view did not answer for pikachu');
if (later?.presence !== 'future' || Object.keys(later).length !== 3) throw new Error('a later move is not a stub');
if (!listed.some(f => f.id === 'pikachu') || listed.some(f => f.id === 'pichu')) throw new Error('the view list is not as of the group');
console.log('ok ' + meta.dataVersion + ' ' + learnset.versionGroup);
`);
    const output = run('node', ['check.mjs'], app).trim();
    failOn(runReadmeBlocks(app, readme));
    return { files, output };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const i = process.argv.indexOf('--tarball');
  const path = i >= 0 ? process.argv[i + 1] : undefined;
  if (i >= 0 && !path) throw new Error('--tarball needs a path');
  console.log(smokePack(path).output);
}
