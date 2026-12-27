import { expect, test } from 'bun:test';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { writeGolden } from '../../scripts/checks/golden';

const dir = () => mkdtempSync(join(tmpdir(), 'golden-'));
const types = (...entries: [string, unknown][]) => new Map<string, unknown>([['types', Object.fromEntries(entries)]]);

test('writeGolden rewrites only the listed IDs, adds and drops none, and leaves unchanged files alone', () => {
  const d = dir();
  writeFileSync(join(d, 'types.json'), JSON.stringify({ fire: { id: 'fire', v: 1 } }));
  const data = types(['fire', { id: 'fire', v: 2 }], ['water', { id: 'water', v: 1 }]);
  expect(writeGolden(data, d)).toEqual(['types:fire']);
  expect(JSON.parse(readFileSync(join(d, 'types.json'), 'utf8'))).toEqual({ fire: { id: 'fire', v: 2 } });
  const before = statSync(join(d, 'types.json')).mtimeMs;
  expect(writeGolden(data, d)).toEqual([]);
  expect(statSync(join(d, 'types.json')).mtimeMs).toBe(before);
});

test('writeGolden throws when a listed ID is missing from the build', () => {
  const d = dir();
  writeFileSync(join(d, 'types.json'), JSON.stringify({ fire: { id: 'fire' } }));
  expect(() => writeGolden(types(['water', { id: 'water' }]), d)).toThrow('golden record "types:fire" is missing from the build');
});

test('golden without --write, or with --cache beside --fixtures, exits 2', async () => {
  const { main } = await import('../../scripts/golden');
  const realExit = process.exit;
  const realError = console.error;
  const printed: string[] = [];
  console.error = (...args: unknown[]) => { printed.push(args.join(' ')); };
  process.exit = ((code?: number) => { throw new Error(`exit ${code}`); }) as never;
  try {
    await expect(main([])).rejects.toThrow('exit 2');
    await expect(main(['--fixtures'])).rejects.toThrow('exit 2');
    await expect(main(['--write', '--fixtures', '--cache', '.cache/sources'])).rejects.toThrow('exit 2');
  } finally {
    process.exit = realExit;
    console.error = realError;
  }
  expect(printed[0]).toContain('Usage: bun run golden --write');
});

test('golden --fixtures passes the shrink check after a real run and leaves its manifests alone', () => {
  // A whole copy, because the build takes exceptions from the root only when its scripts live there too.
  const root = dir();
  cpSync('.', root, { recursive: true, filter: path => !['node_modules', '.cache', '.git', 'data'].includes(path) });
  symlinkSync(resolve('node_modules'), join(root, 'node_modules'));
  // The committed manifest holds real counts, far above the fixtures'.
  const counts = readFileSync('manifests/build-manifest.json', 'utf8');
  const real = join(root, '.cache/golden/manifests/build-manifest.json');
  mkdirSync(dirname(real), { recursive: true });
  writeFileSync(real, counts);
  const run = Bun.spawnSync([process.execPath, 'scripts/golden.ts', '--write', '--fixtures'], { cwd: root });
  expect(run.stderr.toString()).toBe('');
  expect(run.exitCode).toBe(0);
  expect(readFileSync(real, 'utf8')).toBe(counts);
}, 120_000);

test('golden --fixtures neither reads nor writes .cache/sources', async () => {
  const { main } = await import('../../scripts/golden');
  const root = dir();
  for (const file of ['package.json', 'bun.lock']) copyFileSync(resolve(file), join(root, file));
  symlinkSync(resolve('node_modules'), join(root, 'node_modules'));
  // A file where the directory belongs makes every read and write of the shared cache throw.
  mkdirSync(join(root, '.cache'));
  writeFileSync(join(root, '.cache/sources'), 'untouched');
  await main(['--write', '--fixtures', '--only', 'types'], root);
  expect(readFileSync(join(root, '.cache/sources'), 'utf8')).toBe('untouched');
});
