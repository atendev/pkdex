import { describe, expect, test } from 'bun:test';
import { buildPokedexes, CoverageTableSchema, type PokedexInputs } from '../../scripts/build/pokedex.ts';
import { buildCrosswalk, loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { marker } from '../../scripts/history/markers.ts';
import { isMissing } from '../../src/missing.ts';
import { ExceptionSet } from '../../scripts/pipeline/exceptions.ts';
import type { RawPokedex } from '../../scripts/pipeline/rawTypes.ts';
import absentJson from '../../exceptions/absent-fields.json';
import numberingJson from '../../exceptions/pokedex-numbering.json';
import tableJson from '../../tables/pokedex-coverage.json';
import golden from '../golden/pokedexes.json';

const SPECIES = { bulbasaur: 1, ivysaur: 2, venusaur: 3, wooper: 194, victini: 494, snivy: 495, servine: 496, koraidon: 1007 };
const species = Object.fromEntries(Object.entries(SPECIES).map(([id, num]) => [id, { num }]));

const row = (name: string, display: string, region: string | null, groups: string[], entries: [string, number][], main = true): RawPokedex => ({
  id: 1,
  name,
  pokedexnames: [{ name: display }],
  is_main_series: main,
  region: region ? { name: region } : null,
  pokedexdescriptions: [],
  pokedexversiongroups: groups.map(g => ({ versiongroup: { name: g, generation: { id: 1 }, versions: [] } })),
  pokemondexnumbers: entries.map(([s, n]) => ({ pokedex_number: n, pokemonspecy: { name: s, pokemonspeciesnames: [{ name: s }] } })),
});

const nationalEntries = Object.entries(SPECIES) as [string, number][];
const rows = (): RawPokedex[] => [
  row('national', 'National', null, [], nationalEntries),
  row('kanto', 'Kanto', 'kanto', ['red-blue', 'yellow'], [['ivysaur', 2], ['bulbasaur', 1], ['venusaur', 3]]),
  row('original-unova', 'Original Unova', 'unova', ['black-white'], [['victini', 0], ['snivy', 1], ['servine', 2]]),
  row('paldea', 'Paldea', 'paldea', ['scarlet-violet'], [['wooper', 1], ['koraidon', 2]]),
  row('kitakami', 'Kitakami', 'paldea', ['scarlet-violet', 'the-teal-mask'], [['wooper', 1]]),
  row('champions', 'Champions', null, ['champions'], [['bulbasaur', 1], ['wooper', 194]], false),
  row('conquest-gallery', 'Gallery', null, [], [['bulbasaur', 1]], false),
];

const groups = [
  ['red-blue', 1, 'kanto'], ['yellow', 1, 'kanto'], ['colosseum', 3, 'orre'], ['xd', 3, 'orre'], ['black-white', 5, 'unova'],
  ['scarlet-violet', 9, 'paldea'], ['the-teal-mask', 9, 'paldea'], ['champions', 9, 'paldea'],
] as const;
const versionGroups = groups.map(([name, generation, region]) => ({ name, generation, regions: [region] }));

const crosswalk = await loadCrosswalk('crosswalk/crosswalk.json');
const absent = new ExceptionSet('absent-fields', absentJson.entries);
const numbering = new ExceptionSet('pokedex-numbering', numberingJson.entries);
const coverage = CoverageTableSchema.parse(tableJson).entries;

const inputs = (over: Partial<PokedexInputs> = {}): PokedexInputs => ({ rows: rows(), versionGroups, species, crosswalk, absent, numbering, coverage, ...over });
const failure = (over: Partial<PokedexInputs>) => {
  try { buildPokedexes(inputs(over)); } catch (e) { return (e as Error).message; }
  throw new Error('expected the build to fail');
};
const withRow = (name: string, edit: (r: RawPokedex) => void): RawPokedex[] => rows().map(r => { if (r.name === name) edit(r); return r; });

const built = buildPokedexes(inputs());

describe('pokedex records (spec 11.4)', () => {
  test('ships every dex but the dropped Conquest gallery, under its PokeAPI name', () => {
    expect(Object.keys(built.pokedexes)).toEqual(['champions', 'kanto', 'kitakami', 'national', 'original-unova', 'paldea']);
    for (const p of Object.values(built.pokedexes)) expect(p.sourceIds).toEqual({ pokeapi: p.id });
  });
  test('introducedIn is the lowest generation of its version groups', () => {
    expect(built.pokedexes.kitakami!.introducedIn).toBe(9);
    expect(built.pokedexes.kanto!.introducedIn).toBe(1);
    expect(built.pokedexes.national!.introducedIn).toBe(1);
    expect(built.pokedexes.national!.versionGroups).toContain('red-blue');
    expect(built.pokedexes.national!.versionGroups).not.toContain('xd');
  });
  test('region is absent on national and champions, and entries are in number order', () => {
    expect(built.pokedexes.national).not.toHaveProperty('region');
    expect(built.pokedexes.champions).not.toHaveProperty('region');
    expect(built.pokedexes.champions!.isMainSeries).toBe(false);
    expect(built.pokedexes.kanto!.entries.map(e => e.number)).toEqual([1, 2, 3]);
  });
  test('a dex that starts at 0 passes (Unova)', () => {
    expect(built.pokedexes['original-unova']!.entries[0]).toEqual({ species: 'victini', number: 0 });
  });
  test('the index carries id, name, sourceIds, region and versionGroups only', () => {
    expect(built.index.find(i => i.id === 'kitakami')).toEqual({ id: 'kitakami', name: 'Kitakami', sourceIds: { pokeapi: 'kitakami' }, region: 'paldea', versionGroups: ['scarlet-violet', 'the-teal-mask'] });
    expect(built.index.find(i => i.id === 'national')).not.toHaveProperty('region');
  });
  test('matches the golden records', () => {
    for (const [id, record] of Object.entries(golden.pokedexes)) expect(built.pokedexes[id]).toEqual(record as never);
    expect(built.versionGroups).toEqual(golden.versionGroups as never);
  });
});

describe('species reverse index (spec 11.5)', () => {
  test('maps a species to [pokedexId, number] pairs in dex ID order', () => {
    expect(built.speciesPokedexes.wooper).toEqual([['champions', 194], ['kitakami', 1], ['national', 194], ['paldea', 1]]);
    expect(built.speciesPokedexes.victini).toEqual([['national', 494], ['original-unova', 0]]);
  });
  test('lists every species that has an entry, once per pair', () => {
    expect(Object.keys(built.speciesPokedexes)).toHaveLength(Object.keys(SPECIES).length);
    expect(Object.values(built.speciesPokedexes).flat()).toHaveLength(Object.values(built.pokedexes).reduce((n, p) => n + p.entries.length, 0));
  });
});

describe('pokedexCoverage (spec 11.6)', () => {
  test('present is derived from the dexes, the table gives no-dex', () => {
    expect(built.versionGroups['red-blue']).toEqual({ status: 'present', pokedexes: ['kanto', 'national'] });
    expect(built.versionGroups['scarlet-violet']).toEqual({ status: 'present', pokedexes: ['kitakami', 'paldea'] });
    expect(built.versionGroups.colosseum).toEqual({ status: 'no-dex', pokedexes: [] });
    expect(built.versionGroups.xd!.status).toBe('no-dex');
  });
  test('a group with no dex and no table entry fails the build', () => {
    expect(failure({ rows: rows().filter(r => r.name !== 'champions') })).toContain('version group champions: no shipped dex lists it');
  });
  test('a table entry for a group that has a dex is reported as stale', () => {
    const stale = [...coverage, { key: 'yellow', status: 'not-in-sources' as const, reason: 'x', citation: 'y', added: '2026-12-02' }];
    const result = buildPokedexes(inputs({ coverage: stale }));
    expect(result.notes).toEqual(['pokedex-coverage: stale entry yellow (not-in-sources), it has a dex now (kanto, national)']);
    expect(result.versionGroups.yellow!.status).toBe('present');
  });
  test('a table entry for an unknown group fails the build', () => {
    expect(failure({ coverage: [...coverage, { key: 'nope', status: 'no-dex', reason: 'x', citation: 'y', added: '2026-12-02' }] })).toContain('pokedex-coverage: nope is not a PokeAPI version group');
  });
  test('the table rejects a present status and a missing citation', () => {
    expect(CoverageTableSchema.safeParse({ entries: [{ key: 'a', status: 'present', reason: 'x', citation: 'y', added: '2026-12-02' }] }).success).toBe(false);
    expect(CoverageTableSchema.safeParse({ entries: [{ key: 'a', status: 'no-dex', reason: 'x', added: '2026-12-02' }] }).success).toBe(false);
  });
});

describe('section 11.7 checks (each one an error)', () => {
  test('a duplicate number', () => {
    expect(failure({ rows: withRow('kanto', r => { r.pokemondexnumbers[2]!.pokedex_number = 2; }) })).toContain('pokedex kanto: number 2 is used twice');
  });
  test('a duplicate species', () => {
    expect(failure({ rows: withRow('kanto', r => { r.pokemondexnumbers[2]!.pokemonspecy.name = 'bulbasaur'; }) })).toContain('pokedex kanto: species bulbasaur is listed twice');
  });
  test('a numbering gap after the first number', () => {
    expect(failure({ rows: withRow('kanto', r => { r.pokemondexnumbers[2]!.pokedex_number = 5; }) })).toContain('pokedex kanto: numbering gap between 2 and 5');
  });
  test('national disagreeing with species num, in both directions', () => {
    expect(failure({ rows: withRow('national', r => { r.pokemondexnumbers[0]!.pokedex_number = 9; }) })).toContain('pokedex national: bulbasaur is numbered 9, but its National Dex number is 1');
    expect(failure({ rows: withRow('national', r => { r.pokemondexnumbers.pop(); }) })).toContain('pokedex national: species koraidon (num 1007) is missing');
  });
  test('champions must be numbered by National Dex number', () => {
    expect(failure({ rows: withRow('champions', r => { r.pokemondexnumbers[1]!.pokedex_number = 195; }) })).toContain('pokedex champions: wooper is numbered 195, but its National Dex number is 194');
  });
  test('an unresolved entry species', () => {
    expect(failure({ rows: withRow('kanto', r => { r.pokemondexnumbers[0]!.pokemonspecy.name = 'missingno'; }) })).toContain('species missingno does not resolve');
  });
  test('a new PokeAPI dex with no drop entry ships, and a name that is not a slug has no match', () => {
    expect(buildPokedexes(inputs({ rows: [...rows(), row('new-dex', 'New', 'kanto', ['red-blue'], [['bulbasaur', 1]])] })).pokedexes['new-dex']).toBeDefined();
    expect(failure({ rows: [...rows(), row('New Dex', 'New', 'kanto', ['red-blue'], [['bulbasaur', 1]])] })).toContain('pokedex row New Dex has no match and no entry');
  });
  test('a stale drop entry fails the build', () => {
    expect(failure({ rows: rows().filter(r => r.name !== 'conquest-gallery') })).toContain('stale entry');
  });
  test('an invalid region value', () => {
    expect(failure({ rows: withRow('kanto', r => { r.region = { name: 'narnia' }; }) })).toContain('pokedex kanto: region narnia is not a PokeAPI region');
  });
  test('a version group PokeAPI does not have', () => {
    expect(failure({ rows: withRow('kanto', r => { r.pokedexversiongroups.push({ versiongroup: { name: 'nope', generation: { id: 1 }, versions: [] } }); }) })).toContain('version group nope is not a PokeAPI version group');
  });
  test('a dex with no generation needs an absent-fields entry', () => {
    expect(failure({ rows: withRow('kanto', r => { r.pokedexversiongroups = []; }) })).toContain('pokedex:kanto:introducedIn');
  });
  test('a file over the cap, and the reverse index over the cap', () => {
    expect(failure({ fileCap: 200 })).toContain('byte cap');
    expect(failure({ fileCap: 200 })).toContain('indexes/species-pokedexes');
  });
  test('a malformed source row fails the schema', () => {
    expect(failure({ rows: withRow('kanto', r => { r.pokedexnames = []; }) })).toContain('pokedex kanto: no English name');
  });
});

describe('crosswalk', () => {
  test('conquest-gallery is the one drop, with a reason', () => {
    const drops = buildCrosswalk(JSON.parse(JSON.stringify({ entries: crosswalk.entries }))).entries.filter(e => e.resource === 'pokedex');
    expect(drops).toHaveLength(1);
    expect(drops[0]).toMatchObject({ kind: 'drop', row: 'conquest-gallery' });
  });
});
