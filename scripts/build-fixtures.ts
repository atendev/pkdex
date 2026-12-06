/** Builds `data/` from the committed trimmed sources, with no network. `ci.yml` packs it as the preview of a schema change. */
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runBuild } from './pipeline/build';
import { parseArgs } from './pipeline/cli';
import { FIXTURE_STEPS, fixtureSources } from './pipeline/fixtureSources';

/**
 * Runs every step and the gate on the fixtures and writes `data/`. The committed `manifests/` and the source cache
 * are left alone. Throws when `data/` exists, unless `force`, so a real build is never overwritten by accident.
 */
export async function buildFixtureData(root: string, opts: { force?: boolean } = {}): Promise<void> {
  if (!opts.force && existsSync(join(root, 'data'))) {
    throw new Error('data/ exists, and the fixture build would replace it with partial data. Move it away or pass --force.');
  }
  const cache = await mkdtemp(join(tmpdir(), 'pkdex-fixture-cache-'));
  try {
    const args = ['--out', 'data', '--manifests', '.cache/preview/manifests', '--cache', cache];
    await rm(join(root, '.cache/preview'), { recursive: true, force: true });
    await runBuild(parseArgs(args), { root, reportDir: join(root, '.cache/preview/reports'), ...fixtureSources(), steps: FIXTURE_STEPS });
  } finally {
    await rm(cache, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  buildFixtureData(resolve(import.meta.dirname, '..'), { force: process.argv.includes('--force') }).catch(err => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
