import { describe, expect, test } from 'bun:test';
import { buildFormesIndex, buildItemHolders, buildVersionGroupIndexes, GROUP_INDEX_FIELDS, INDEX_FIELDS } from '../../scripts/build/indexes';
import { loadRecordTypes } from '../../scripts/checks/history';
import { checkItemHolders, checkVersionGroupIndexes } from '../../scripts/checks/indexes';
import { resolveFields } from '../../scripts/docs/records';
import { buildLayout } from '../../scripts/pipeline/layout';
import { NOTES } from '../../scripts/history/markers';

const none = { missing: 'did-not-exist', note: NOTES['did-not-exist'] } as const;
const groups = ['red-blue', 'scarlet-violet'];
const formes = {
  gengar: {
    id: 'gengar', types: ['ghost', 'poison'], abilities: { '0': 'cursedbody' },
    heldItems: [{ item: 'spelltag', game: 'red', rarity: 5 }, { item: 'spelltag', game: 'blue', rarity: 50 }],
    history: { 'red-blue': { abilities: none } },
  },
  clefable: {
    id: 'clefable', types: ['fairy'], abilities: { '0': 'cutecharm', H: 'unaware' },
    history: { 'red-blue': { types: ['normal'], abilities: { '0': 'cutecharm', H: none }, baseStats: {} } },
  },
};
const moves = {
  tackle: { id: 'tackle', type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, flags: ['contact'], history: { 'red-blue': { power: 35, accuracy: 95, priority: 1 } } },
};
const abilities = { cursedbody: { id: 'cursedbody', flags: ['breakable'], history: { 'red-blue': { effect: 'x' } } } };
const records = { formes, moves, abilities, items: {} };

const tree = () => {
  const index = buildVersionGroupIndexes(records as never, groups);
  const files: Record<string, unknown> = {
    'formes/index.json': buildFormesIndex(formes as never),
    'moves/index.json': Object.values(moves).map(({ history, ...row }) => row),
    'abilities/index.json': Object.values(abilities).map(({ history, ...row }) => row),
    'indexes/item-holders.json': buildItemHolders(formes as never),
    ...Object.fromEntries(groups.map(vg => [`indexes/version-groups/${vg}.json`, index[vg]])),
  };
  return structuredClone(files) as Record<string, any>;
};
const check = (files: Record<string, unknown>) => [
  ...checkVersionGroupIndexes({ read: p => files[p], ...records, versionGroups: groups }),
  ...checkItemHolders({ read: p => files[p], formes }),
];

describe('per-group indexes', () => {
  test('hold only the history index fields that differ from the snapshot row, markers included', () => {
    const index = buildVersionGroupIndexes(records as never, groups);
    expect(index['red-blue']).toEqual({
      formes: { clefable: { types: ['normal'], abilities: ['cutecharm'] }, gengar: { abilities: none } },
      moves: { tackle: { power: 35, accuracy: 95 } },
    });
    expect(index['scarlet-violet']).toEqual({});
    expect(Object.keys(index['red-blue']!.formes!)).toEqual(['clefable', 'gengar']);
  });

  test('the row fields are exactly the index fields tagged @history', () => {
    const types = loadRecordTypes();
    const tagged = (record: string, kind: string) => resolveFields(types, record).filter(f => f.history && [...INDEX_FIELDS[kind]!, 'name'].includes(f.name)).map(f => f.name).sort();
    for (const [kind, record] of [['species', 'Species'], ['formes', 'Forme'], ['moves', 'Move'], ['abilities', 'Ability'], ['items', 'Item']] as const) {
      expect(tagged(record, kind)).toEqual([...((GROUP_INDEX_FIELDS as Record<string, readonly string[]>)[kind] ?? [])].sort());
    }
  });

  test('item holders list every held item row by item', () => {
    expect(buildItemHolders(formes as never)).toEqual({ spelltag: [['gengar', 'red', 5], ['gengar', 'blue', 50]] });
  });

  test('the checks pass on built files', () => {
    expect(check(tree())).toEqual([]);
  });

  test.each<[string, (files: Record<string, any>) => void]>([
    ['a missing group file', f => { delete f['indexes/version-groups/scarlet-violet.json']; }],
    ['a dropped row', f => { delete f['indexes/version-groups/red-blue.json'].moves.tackle; }],
    ['a wrong value', f => { f['indexes/version-groups/red-blue.json'].moves.tackle.power = 90; }],
    ['a row equal to the snapshot', f => { f['indexes/version-groups/red-blue.json'].moves.tackle.pp = 35; }],
    ['a field that is not a history field', f => { f['indexes/version-groups/red-blue.json'].moves.tackle.gimmick = 'z'; }],
    ['a row with no overlay behind it', f => { f['indexes/version-groups/scarlet-violet.json'].moves = { tackle: { power: 1 } }; }],
    ['an unknown ID', f => { f['indexes/version-groups/red-blue.json'].moves.pound = { power: 1 }; }],
  ])('index:version-group fails on %s', (_, breakIt) => {
    const files = tree();
    breakIt(files);
    expect(check(files).map(f => f.check)).toContain('index:version-group');
  });

  test.each([null, 1, 'x'])('index:version-group reports a group file that reads %p', value => {
    const files = tree();
    files['indexes/version-groups/red-blue.json'] = value;
    expect(check(files).map(f => f.check)).toEqual(['index:version-group']);
  });

  test('index:version-group fails on a hidden slot marker the flat ability list cannot carry', () => {
    const unsourced = { missing: 'no-source', note: NOTES['no-source'] };
    const clefable = { ...formes.clefable, history: { 'red-blue': { ...formes.clefable.history['red-blue'], abilities: { '0': 'cutecharm', H: unsourced } } } };
    const files = tree();
    const findings = checkVersionGroupIndexes({ read: p => files[p], ...records, formes: { ...formes, clefable }, versionGroups: groups });
    expect(findings.map(f => f.message)).toEqual([expect.stringContaining('abilities.H')]);
  });

  test.each<[string, (files: Record<string, any>) => void]>([
    ['a missing file', f => { delete f['indexes/item-holders.json']; }],
    ['a dropped tuple', f => { f['indexes/item-holders.json'].spelltag.pop(); }],
    ['a wrong rarity', f => { f['indexes/item-holders.json'].spelltag[0][2] = 6; }],
    ['a repeated tuple', f => { f['indexes/item-holders.json'].spelltag.push(['gengar', 'red', 5]); }],
    ['an empty list', f => { f['indexes/item-holders.json'].leftovers = []; }],
  ])('index:item-holders fails on %s', (_, breakIt) => {
    const files = tree();
    breakIt(files);
    expect(check(files).map(f => f.check)).toContain('index:item-holders');
  });
});

describe('buildLayout', () => {
  const build = (formesIndex: unknown) => {
    const outputs: Record<string, unknown> = { ...records, formesIndex, versionGroups: Object.fromEntries(groups.map(id => [id, { id }])) };
    return buildLayout({
      get: name => outputs[name],
      meta: { schemaVersion: 2, dataVersion: '0.0.0', generatedAt: '2026-01-01T00:00:00.000Z', sources: { pkmn: {}, pokeapi: '2026-01-01' }, trust: {} },
      notices: { notice: '', licenseData: '' },
    });
  };
  const failed = (formesIndex: unknown) => build(formesIndex).findings.filter(f => f.check.startsWith('index:'));

  test('writes one index per group and the item holders, and reports each size', () => {
    const layout = build(buildFormesIndex(formes as never));
    const paths = layout.files.map(f => f.path);
    expect(paths).toContain('indexes/item-holders.json');
    for (const vg of groups) expect(layout.groupIndexBytes[vg]).toBe(Buffer.byteLength(layout.files.find(f => f.path === `indexes/version-groups/${vg}.json`)!.content));
    expect(failed(buildFormesIndex(formes as never))).toEqual([]);
  });

  test('fails when the snapshot index is stale against the records', () => {
    const stale = buildFormesIndex(formes as never).map(row => ({ ...row, types: ['water'] }));
    expect(failed(stale).map(f => f.check)).toContain('index:version-group');
  });
});
