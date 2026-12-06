import { describe, expect, test } from 'bun:test';
import { checkConflictEntries, checkConflicts, parseConflictKey, checkOverrideKeys, pokeapiOverrides, type Comparison } from '../../scripts/history/conflicts';
import { GranularityRecord } from '../../scripts/history/granularity';
import type { HistoryGroup } from '../../scripts/history/groups';
import { differenceFromReference, resolveAt, type ChangeRow } from '../../scripts/history/pokeapiDifference';
import { checkStaleExceptions } from '../../scripts/checks/stale';
import { ExceptionSet, parseExceptions } from '../../scripts/pipeline/exceptions';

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
/** `checkConflicts` plus the gate's stale check, which runs after every check that can use an entry. */
const withStale = (comparisons: Comparison[], entries: ExceptionSet) => [...checkConflicts(comparisons, entries), ...checkStaleExceptions([entries], new Map([['history', {}]]))];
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
    expect(withStale([comparison], set('move:rest:pp:scarlet-violet')).map(f => f.check)).toEqual(['history:conflict', 'history:conflict-stale']);
  });
});

describe('a PokeAPI winner', () => {
  const key = 'species:toedscool:eggGroups:scarlet-violet';
  const good = 'PokeAPI wins with grass; @pkmn gives field. PKHeX 9b5f0cb6 personal_sv gives Grass only.';
  const winner = (reason: string) => new ExceptionSet('history-conflicts', [{ key, reason, added: '2026-12-05', winner: 'pokeapi' }]);
  const checks = (reason: string) => checkConflictEntries(winner(reason), known).map(f => f.check);

  test('passes with the prefix and a PKHeX or pret citation', () => {
    expect(checks(good)).toEqual([]);
    expect(checks('PokeAPI wins with always; @pkmn gives 95. pret/pokeemerald acea1ac9 has no accuracycheck.')).toEqual([]);
  });

  test('fails without a citation', () => {
    expect(checks('PokeAPI wins with grass; @pkmn gives field. The check agrees.')).toEqual(['history:conflict-citation']);
    expect(checks('PokeAPI wins with grass; @pkmn gives field. See PKHeX.')).toEqual(['history:conflict-citation']);
  });

  test('fails on a bad prefix, and on a PokeAPI reason with no winner field', () => {
    expect(checks('@pkmn wins with field; PokeAPI gives grass. PKHeX 9b5f0cb6.')).toEqual(['history:conflict-prefix']);
    expect(checks('PokeAPI wins with grass. PKHeX 9b5f0cb6.')).toEqual(['history:conflict-prefix']);
    expect(checkConflictEntries(set(key, good), known).map(f => f.check)).toEqual(['history:conflict-prefix']);
  });

  test('is excused only while the sources disagree, then goes stale', () => {
    const disagree: Comparison = { kind: 'species', id: 'toedscool', fieldPath: 'eggGroups', versionGroup: 'scarlet-violet', a: { source: '@pkmn', value: ['field'] }, b: { source: 'pokeapi', value: ['grass'] } };
    expect(checkConflicts([disagree], winner(good))).toEqual([]);
    const agree = { ...disagree, a: { source: '@pkmn', value: ['grass'] } };
    expect(withStale([agree], winner(good)).map(f => f.check)).toEqual(['history:conflict-stale']);
  });

  test('must be keyed at the reference group of its generation', () => {
    const groups = new Map([['scarlet-violet', { generation: 9 }], ['the-teal-mask', { generation: 9 }]]);
    expect(checkOverrideKeys(winner(good), groups)).toEqual([]);
    const off = new ExceptionSet('history-conflicts', [{ key: key.replace('scarlet-violet', 'the-teal-mask'), reason: good, added: '2026-12-05', winner: 'pokeapi' }]);
    expect(checkOverrideKeys(off, groups).map(f => f.check)).toEqual(['history:conflict-reference']);
  });

  test('lists the overridden places by generation', () => {
    const groups = new Map([['scarlet-violet', { generation: 9 }]]);
    expect([...pokeapiOverrides(winner(good), groups)]).toEqual(['species:toedscool:eggGroups:9']);
    expect([...pokeapiOverrides(set(key, good), groups)]).toEqual([]);
  });

  test('parses winner only in history-conflicts.json, with the one value pokeapi', () => {
    const entry = { key, reason: good, added: '2026-12-05' };
    expect(parseExceptions('exceptions/history-conflicts.json', { entries: [{ ...entry, winner: 'pokeapi' }] }).errors).toEqual([]);
    expect(parseExceptions('exceptions/history-conflicts.json', { entries: [{ ...entry, winner: 'pkmn' }] }).errors).toHaveLength(1);
    expect(parseExceptions('exceptions/other.json', { entries: [{ ...entry, winner: 'pokeapi' }] }).errors).toHaveLength(1);
  });
});

test('granularity is generation unless a group source has a row', () => {
  const record = new GranularityRecord();
  record.note('accuracy', 'diamond-pearl');
  expect(record.of('accuracy', 'diamond-pearl')).toBe('version-group');
  expect(record.of('accuracy', 'platinum')).toBe('generation');
});
