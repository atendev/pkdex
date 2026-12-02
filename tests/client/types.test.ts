import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));

test('the consumer file typechecks, and every @ts-expect-error line really errors', () => {
  const run = spawnSync('node', [`${root}node_modules/typescript/bin/tsc`, '-p', 'tests/client/tsconfig.json'], {
    cwd: root, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=12000' },
  });
  expect(run.stdout + run.stderr).toBe('');
  expect(run.status).toBe(0);
}, 180_000);
