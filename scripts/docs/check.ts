import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { checkMarkers } from './regions.ts';
import { expectedPages, lintRecords, ROOT } from './schema.ts';

const SKIP_DIRS = new Set(['node_modules', '.git', '.cache', '.plan', 'dist', 'data', 'out', 'coverage']);
const REMOVED_SPRITE_METHODS = ['getSprites', 'getAllSprites'];

export function markdownFiles(root: string = ROOT): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const full = `${dir}/${name}`;
      if (statSync(full).isDirectory()) { if (!SKIP_DIRS.has(name) && !name.startsWith('.')) walk(full); } else if (name.endsWith('.md')) out.push(relative(root, full));
    }
  };
  walk(root);
  return out;
}

/** Lines of a Markdown text outside fenced code blocks, with their 1-based line numbers. */
function proseLines(text: string): { n: number; line: string }[] {
  const out: { n: number; line: string }[] = [];
  let fence: string | undefined;
  text.split('\n').forEach((line, i) => {
    const m = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (m) {
      if (!fence) fence = m[1]![0]!.repeat(3);
      else if (line.trim().startsWith(fence)) fence = undefined;
      return;
    }
    if (!fence) out.push({ n: i + 1, line });
  });
  return out;
}

/** GitHub's heading slug: lowercase, drop punctuation, spaces to hyphens. */
export function slug(heading: string): string {
  const plain = heading
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[`*]/g, '')
    .trim();
  const lower = plain.toLowerCase();
  return lower.replace(/[^\p{L}\p{N}\p{M} _-]/gu, '').replace(/ /g, '-');
}

export function anchors(text: string): Set<string> {
  const seen = new Map<string, number>();
  const out = new Set<string>();
  for (const { line } of proseLines(text)) {
    const m = /^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/.exec(line);
    if (!m) continue;
    const base = slug(m[1]!);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    out.add(count === 0 ? base : `${base}-${count}`);
  }
  return out;
}

export function linkTargets(text: string): { n: number; target: string }[] {
  const out: { n: number; target: string }[] = [];
  for (const { n, line } of proseLines(text)) {
    const stripped = line.replace(/`[^`]*`/g, '');
    for (const m of stripped.matchAll(/!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) out.push({ n, target: m[1]! });
    const ref = /^ {0,3}\[[^\]]+\]:\s*<?(\S+?)>?(?:\s+.*)?$/.exec(stripped);
    if (ref) out.push({ n, target: ref[1]! });
  }
  return out;
}

export function checkLinks(root: string = ROOT, files: string[] = markdownFiles(root)): string[] {
  const problems: string[] = [];
  const anchorCache = new Map<string, Set<string>>();
  const anchorsOf = (path: string) => {
    let a = anchorCache.get(path);
    if (!a) { a = anchors(readFileSync(path, 'utf8')); anchorCache.set(path, a); }
    return a;
  };
  for (const file of files) {
    for (const { n, target } of linkTargets(readFileSync(`${root}/${file}`, 'utf8'))) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) continue;
      const hash = target.indexOf('#');
      const pathPart = decodeURIComponent(hash === -1 ? target : target.slice(0, hash));
      const anchor = hash === -1 ? undefined : decodeURIComponent(target.slice(hash + 1));
      const dest = pathPart === '' ? resolve(root, file) : resolve(root, dirname(file), pathPart);
      if (!dest.startsWith(root) || !existsSync(dest)) { problems.push(`${file}:${n}: broken link ${target}`); continue; }
      if (anchor && dest.endsWith('.md') && !statSync(dest).isDirectory() && !anchorsOf(dest).has(anchor)) problems.push(`${file}:${n}: no anchor #${anchor} in ${relative(root, dest)}`);
    }
  }
  return problems;
}

export function tsBlocks(text: string): { n: number; code: string }[] {
  const out: { n: number; code: string }[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const open = /^(`{3,})(ts|typescript)\s*$/.exec(lines[i]!);
    if (!open) continue;
    const body: string[] = [];
    let j = i + 1;
    while (j < lines.length && !lines[j]!.startsWith(open[1]!)) body.push(lines[j++]!);
    out.push({ n: i + 1, code: body.join('\n') });
    i = j;
  }
  return out;
}

export function checkSnippets(root: string = ROOT, files: string[] = markdownFiles(root)): string[] {
  const dtsPath = `${root}/dist/index.d.ts`;
  if (!existsSync(dtsPath)) return ['snippets: dist/index.d.ts is missing (run tsc -p tsconfig.build.json first)'];
  const dir = `${root}/.cache/snippets`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const origin = new Map<string, string>();
  for (const file of files) {
    for (const b of tsBlocks(readFileSync(`${root}/${file}`, 'utf8'))) {
      const name = `${file.replace(/[^A-Za-z0-9]+/g, '_')}_L${b.n}.ts`;
      writeFileSync(`${dir}/${name}`, `${b.code}\nexport {};\n`);
      origin.set(name, `${file}:${b.n}`);
    }
  }
  if (origin.size === 0) return [];
  writeFileSync(`${dir}/tsconfig.json`, JSON.stringify({
    compilerOptions: {
      target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', strict: true, noEmit: true, skipLibCheck: true,
      types: ['node'], typeRoots: [`${root}/node_modules/@types`], baseUrl: '.', paths: { pkdex: ['../../dist/index.d.ts'] },
    },
    include: ['*.ts'],
  }));
  const tsc = spawnSync(`${root}/node_modules/.bin/tsc`, ['-p', `${dir}/tsconfig.json`, '--pretty', 'false'], { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=12000' } });
  if (tsc.status === 0) return [];
  const lines = `${tsc.stdout}${tsc.stderr}`.split('\n').filter(l => l.trim() !== '');
  return lines.map(l => {
    const m = /^([^(]+\.ts)\((\d+),/.exec(l);
    const base = m ? m[1]!.split('/').pop()! : '';
    const where = origin.get(base);
    return `snippet ${where ?? base}: ${l.replace(/^.*?\.ts\(\d+,\d+\): /, '')}`;
  });
}

export function checkRemovedSprites(root: string = ROOT, files: string[] = markdownFiles(root)): string[] {
  const problems: string[] = [];
  const scoped = files.filter(f => f === 'README.md' || f.startsWith('docs/'));
  for (const file of scoped) {
    readFileSync(`${root}/${file}`, 'utf8').split('\n').forEach((line, i) => {
      for (const name of REMOVED_SPRITE_METHODS) if (line.includes(name)) problems.push(`${file}:${i + 1}: removed sprite method ${name}`);
    });
  }
  return problems;
}

export function checkSchemaFresh(root: string = ROOT): string[] {
  const problems = lintRecords().map(p => `record docs: ${p}`);
  for (const [path, text] of expectedPages()) {
    const full = `${root}/${path}`;
    if (!existsSync(full) || readFileSync(full, 'utf8') !== text) problems.push(`${path} is stale (run bun run docs:schema)`);
  }
  return problems;
}

if (import.meta.main) {
  const gates: [string, () => string[]][] = [
    ['schema reference and field docs', () => checkSchemaFresh()],
    ['generated-region markers', () => checkMarkers()],
    ['ts snippets typecheck', () => checkSnippets()],
    ['relative links and anchors', () => checkLinks()],
    ['no removed sprite methods in docs', () => checkRemovedSprites()],
  ];
  let failed = false;
  for (const [name, run] of gates) {
    const problems = run();
    if (problems.length > 0) { failed = true; console.error(`FAIL ${name}\n${problems.map(p => `  ${p}`).join('\n')}`); } else console.log(`ok   ${name}`);
  }
  if (failed) process.exit(1);
}
