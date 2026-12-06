import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const reportPath = join(root, 'api', 'pkdex.d.ts');

/** A snapshot of every declaration `tsc` emits for `src/`, internal modules included, so any public type change shows as a diff: sorted by file and joined under file headers. The package version is masked so a release bump is not an API change. */
export function renderApiReport(): string {
  const out = mkdtempSync(join(tmpdir(), 'pkdex-api-'));
  try {
    const run = spawnSync('node', [join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.build.json', '--emitDeclarationOnly', '--outDir', out], {
      cwd: root, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=12000' },
    });
    if (run.status !== 0) throw new Error(`tsc failed:\n${run.stdout}${run.stderr}`);
    const files = readdirSync(out, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.d.ts')).map(f => f.split('\\').join('/')).sort();
    return files.map(f => `// ===== ${f} =====\n${readFileSync(join(out, f), 'utf8').replace(/PACKAGE_VERSION = "[^"]*"/, 'PACKAGE_VERSION = "<version>"').trimEnd()}\n`).join('\n');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  mkdirSync(dirname(reportPath), { recursive: true });
  writeFileSync(reportPath, renderApiReport());
  console.log(`wrote ${reportPath}`);
}
