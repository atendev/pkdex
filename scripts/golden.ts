import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBuild } from './pipeline/build';
import { CliError, parseArgs } from './pipeline/cli';
import { FIXTURE_STEPS, fixtureSources, withFixtureCache } from './pipeline/fixtureSources';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const USAGE = `Usage: bun run golden --write [--fixtures] [build flags]

Runs a build and rewrites the records listed in tests/golden/*.json from it. IDs are never added or dropped.
--fixtures builds from the committed trimmed sources with no network. It refuses to run without --write, and the build goes to .cache/golden, never to data/.
It keeps its manifests apart from a real run's, so the shrink check never compares the two.
It uses a temporary source cache, never .cache/sources, so it refuses --cache.`;

/** `bun run golden --write`: rewrites the golden records the build no longer matches, for the listed IDs only (spec 12.4). */
export async function main(argv: readonly string[], root = repoRoot): Promise<void> {
  if (!argv.includes('--write')) {
    console.error(USAGE);
    process.exit(2);
  }
  const fixtures = argv.includes('--fixtures');
  const rest = argv.filter(a => a !== '--write' && a !== '--fixtures');
  let cli;
  try {
    cli = parseArgs(['--out', '.cache/golden/data', '--manifests', fixtures ? '.cache/golden/fixture-manifests' : '.cache/golden/manifests', ...rest]);
  } catch (err) {
    if (err instanceof CliError) {
      console.error(err.message);
      process.exit(2);
    }
    throw err;
  }
  if (fixtures && cli.cache !== undefined) {
    console.error(USAGE);
    process.exit(2);
  }
  const env = { root, writeGolden: true, reportDir: join(root, '.cache/golden/reports') };
  if (!fixtures) {
    await runBuild(cli, env);
    return;
  }
  await withFixtureCache(cache => runBuild({ ...cli, cache }, { ...env, ...fixtureSources(), steps: FIXTURE_STEPS }));
}

if (import.meta.main) {
  main(process.argv.slice(2)).catch(err => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
