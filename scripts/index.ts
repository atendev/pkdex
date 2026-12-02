import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBuild } from './pipeline/build';
import { CliError, parseArgs, USAGE } from './pipeline/cli';
import { initLogger } from '@utils/logger';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

async function main() {
  let cli;
  try {
    cli = parseArgs(process.argv.slice(2));
  } catch (err) {
    if (err instanceof CliError) {
      console.error(err.message);
      process.exit(2);
    }
    throw err;
  }
  if (cli.help) {
    console.log(USAGE);
    return;
  }

  await initLogger('build.log');
  const result = await runBuild(cli, { root });
  if (result.inspected) console.log(JSON.stringify(result.inspected, null, 2));
}

main().catch(err => {
  console.error('\n✗ build failed');
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
