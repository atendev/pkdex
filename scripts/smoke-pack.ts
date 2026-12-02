import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function run(cmd: string, args: string[], cwd: string): string {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=12000' } });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed (${r.status}):\n${r.stdout.slice(-2000)}${r.stderr.slice(-2000)}`);
  return r.stdout;
}

export interface SmokeResult { files: string[]; output: string }

/** Packs the package, installs the tarball into an empty project and runs the `node` entry against the packed `data/`. */
export function smokePack(): SmokeResult {
  if (!existsSync(join(root, 'data', 'meta.json'))) throw new Error('data/ is not built, so run `bun run build` first');
  run('bun', ['run', 'compile'], root);
  const work = mkdtempSync(join(tmpdir(), 'pkdex-pack-'));
  try {
    const packs = join(work, 'packs');
    const app = join(work, 'app');
    mkdirSync(packs);
    mkdirSync(app);
    type Packed = { filename: string; files: { path: string }[] };
    const parsed = JSON.parse(run('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', packs], root)) as Packed[] | Record<string, Packed>;
    const packed = (Array.isArray(parsed) ? parsed : Object.values(parsed))[0];
    if (!packed) throw new Error('npm pack reported no package');
    const tarball = join(packs, packed.filename);
    writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'smoke', private: true, type: 'module' }));
    run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', tarball], app);
    writeFileSync(join(app, 'check.mjs'), `
import { createDex, PkdexError } from 'pkdex';
import { readFile } from 'node:fs/promises';
const dex = createDex();
const species = await dex.species.get('pikachu');
const learnset = await dex.learnsets.get('pikachu');
const meta = await dex.meta();
const raw = JSON.parse(await readFile(new URL(import.meta.resolve('pkdex/data/meta.json')), 'utf8'));
if (species?.id !== 'pikachu' || !learnset || learnset.records.length === 0) throw new Error('pikachu did not load');
if (meta.dataVersion !== raw.dataVersion) throw new Error('meta mismatch');
if (!(new PkdexError('bad-argument', 'x') instanceof Error)) throw new Error('PkdexError is not exported');
console.log('ok ' + meta.dataVersion + ' ' + learnset.versionGroup);
`);
    const output = run('node', ['check.mjs'], app).trim();
    return { files: packed.files.map(f => f.path), output };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (import.meta.main) console.log(smokePack().output);
