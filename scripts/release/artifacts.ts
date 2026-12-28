import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { packRelease, tarballSizeFinding } from './packed';

export interface Artifacts {
  tarball: string;
  zip: string;
  checksum: string;
}

function run(cmd: string, args: string[], cwd: string): void {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed (${r.status ?? r.error?.message ?? r.signal})`);
}

/**
 * The pack recipe `ci.yml` (preview) and `release.yml` (release) share (spec 16.5): compile, pack the tarball,
 * zip the built `data/` and write the zip's SHA-256 file. File names carry the `package.json` version.
 * Compiling regenerates `src/generated/` from `data/`. `keepGenerated` compiles the committed files instead, for
 * partial data that lacks some of the values those unions list.
 */
export function buildArtifacts(root: string, destination: string, opts: { compile?: boolean; keepGenerated?: boolean } = {}): Artifacts {
  if (!existsSync(join(root, 'data/meta.json'))) throw new Error('data/meta.json is missing. Build the data first.');
  if (opts.compile !== false) run('bun', opts.keepGenerated ? ['x', 'tsc', '-p', 'tsconfig.build.json'] : ['run', 'compile'], root);
  const out = resolve(root, destination);
  mkdirSync(out, { recursive: true });
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string };
  const tarball = packRelease(root, out);
  const size = tarballSizeFinding(statSync(tarball).size);
  if (size?.severity === 'error') throw new Error(size.message);
  if (size) console.log(`::warning::${size.message}`);
  const zip = join(out, `pkdex-data-v${version}.zip`);
  // `zip` adds to an existing archive, which would keep files the new data dropped.
  rmSync(zip, { force: true });
  run('zip', ['-qr', zip, 'data'], root);
  const checksum = `${zip}.sha256`;
  writeFileSync(checksum, `${createHash('sha256').update(readFileSync(zip)).digest('hex')}  ${basename(zip)}\n`);
  const files = readdirSync(join(root, 'data'), { recursive: true, withFileTypes: true }).filter(e => e.isFile()).length;
  const summary = `### Package size\n- tarball: ${statSync(tarball).size} bytes\n- data zip: ${statSync(zip).size} bytes\n- data files: ${files}\n`;
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  return { tarball, zip, checksum };
}
