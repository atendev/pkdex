import { expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
