import { describe, expect, test } from 'bun:test';
import { checkConflictEntries, checkConflicts, parseConflictKey, type Comparison } from '../../scripts/history/conflicts';
import { GranularityRecord } from '../../scripts/history/granularity';
import type { HistoryGroup } from '../../scripts/history/groups';
import { differenceFromReference, resolveAt, type ChangeRow } from '../../scripts/history/pokeapiDifference';
import { ExceptionSet } from '../../scripts/pipeline/exceptions';

const groups = new Map<string, HistoryGroup>(
  ([['diamond-pearl', 4, 8], ['platinum', 4, 9], ['heartgold-soulsilver', 4, 10], ['black-white', 5, 11]] as const)
    .map(([id, generation, order]) => [id, { id, generation, order }]),
);
const current = { accuracy: 60 as number | null, power: 80 };
const rows: ChangeRow<typeof current>[] = [
  { versionGroup: 'black-white', values: { power: 70, accuracy: null } },
  { versionGroup: 'platinum', values: { accuracy: 70 } },
];

describe('PokeAPI difference', () => {
  test('takes the first later row with a value, else the current value', () => {
    expect(resolveAt(current, rows, 'diamond-pearl', groups)).toEqual({ accuracy: 70, power: 70 });
    expect(resolveAt(current, rows, 'platinum', groups)).toEqual({ accuracy: 60, power: 70 });
    expect(resolveAt(current, rows, 'black-white', groups)).toEqual({ accuracy: 60, power: 80 });
  });

  test('keeps only what differs from the reference group', () => {
    expect(differenceFromReference(current, rows, 'diamond-pearl', groups)).toEqual({ accuracy: 70 });
    expect(differenceFromReference(current, rows, 'platinum', groups)).toEqual({});
  });

  test('refuses a group it does not know', () => {
    expect(() => differenceFromReference(current, rows, 'nope', groups)).toThrow('nope');
  });
});

const known = new Set(['scarlet-violet']);
const set = (key: string, reason = 'pkmn wins') => new ExceptionSet('history-conflicts', [{ key, reason, added: '2026-12-05' }]);
const comparison: Comparison = { kind: 'move', id: 'recover', fieldPath: 'pp', versionGroup: 'scarlet-violet', a: { source: 'pokeapi', value: 10 }, b: { source: '@pkmn', value: 5 } };

describe('history conflicts', () => {
  test('parses plain, nested and evolution keys', () => {
    for (const key of ['move:recover:pp:scarlet-violet', 'forme:cryogonal:baseStats.atk:scarlet-violet', 'evolution:feebas>milotic:ref.item.prismscale:scarlet-violet']) {
      expect(typeof parseConflictKey(key, known)).toBe('object');
    }
  });

  test('rejects malformed keys', () => {
    for (const key of ['recover:pp:scarlet-violet', 'thing:recover:pp:scarlet-violet', 'move:recover:pp:red-green', 'evolution:feebas:absentIn:scarlet-violet', 'move:a>b:pp:scarlet-violet']) {
      expect(checkConflictEntries(set(key), known).map(f => f.check)).toEqual(['history:conflict-key']);
    }
  });

  test('bans patch-state mod citations', () => {
    expect(checkConflictEntries(set('move:recover:pp:scarlet-violet', 'see gen9dlc1'), known).map(f => f.check)).toEqual(['history:patch-state']);
  });

  test('fails an unexcused disagreement and a stale entry', () => {
    expect(checkConflicts([comparison], set('move:recover:pp:scarlet-violet'))).toEqual([]);
    expect(checkConflicts([comparison], set('move:rest:pp:scarlet-violet')).map(f => f.check)).toEqual(['history:conflict', 'history:conflict-stale']);
  });
});

test('granularity is generation unless a group source has a row', () => {
  const record = new GranularityRecord();
  record.note('accuracy', 'diamond-pearl');
  expect(record.of('accuracy', 'diamond-pearl')).toBe('version-group');
  expect(record.of('accuracy', 'platinum')).toBe('generation');
});
