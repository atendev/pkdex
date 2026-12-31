import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import areas from '../../tables/bdsp-encounter-areas.json';
import { buildBdspEncounters, type BdspEncounterInput } from '../../scripts/history/bdspEncounters';
import type { BdspRow } from '../../scripts/history/bdspExtract';
import type { BulbapediaData } from '../../scripts/history/bulbapediaSource';
import { Bulbapedia } from '../../scripts/history/bulbapedia';
import { bulbapediaOf } from './bulbapediaOf';

const row = (over: Partial<BdspRow>): BdspRow => ({ section: '', dex: 396, form: '', versions: 'both', method: 'Grass', min: 2, max: 3, list: false, rates: [40], other: '', ...over });

const input = (rows: BdspRow[], over: Partial<BdspEncounterInput> = {}, pageId = 'bdsp-sinnoh-route-201'): BdspEncounterInput => ({
  bulbapedia: bulbapediaOf({ [pageId]: { rows } }),
  areas: { pages: { [pageId]: { '': ['sinnoh-route-201-area'], '1F': ['lost-tower-1f'] } } },
  wild: {
    repo: '', commit: '', files: {},
    games: {
      bd: { areas: 1, slots: 1, rows: [[396, 0, 2, 4], [399, 0, 2, 3]] },
      sp: { areas: 1, slots: 1, rows: [[396, 0, 2, 4]] },
    },
  } as BdspEncounterInput['wild'],
  species: { starly: { num: 396, formes: ['starly'] }, bidoof: { num: 399, formes: ['bidoof'] }, pidgey: { num: 16, formes: ['pidgey'] } },
  roster: new Set(['starly', 'bidoof', 'pidgey']),
  areaNames: new Set(['sinnoh-route-201-area', 'lost-tower-1f']),
  forms: { '201F': { forme: 'unown', appearance: 'f' }, '422E': { forme: 'shellos', appearance: 'east' }, '396Q': null },
  ...over,
});

const leftOut = (r: ReturnType<typeof buildBdspEncounters>) => r.findings.filter(f => f.check === 'bdsp:left-out').map(f => f.message);

const withLooks: Partial<BdspEncounterInput> = {
  wild: {
    repo: '', commit: '', files: {},
    games: { bd: { areas: 1, slots: 1, rows: [[201, 5, 14, 25], [422, 0, 20, 30], [422, 1, 20, 30]] }, sp: { areas: 1, slots: 1, rows: [[201, 0, 14, 25]] } },
  } as unknown as BdspEncounterInput['wild'],
  species: { unown: { num: 201, formes: ['unown'] }, shellos: { num: 422, formes: ['shellos'] } },
  roster: new Set(['unown', 'shellos']),
};

describe('looks, Solaceon Ruins and the Backlot', () => {
  test('a form row ships with its appearance, checked against every form of the species, and a default look ships without one', () => {
    const r = buildBdspEncounters(input([
      row({ dex: 422, form: 'E', min: 20, max: 30, versions: 'bd' }),
      row({ dex: 422, form: 'West Sea', min: 20, max: 30, versions: 'bd' }),
    ], withLooks));
    expect(r.extra['sinnoh-route-201-area']!.map(e => [e.forme, e.appearance])).toEqual([['shellos', 'east'], ['shellos', undefined]]);
  });

  test('a form the table does not name is an error', () => {
    const r = buildBdspEncounters(input([row({ dex: 422, form: 'Z', min: 20, max: 30 })], withLooks));
    expect(r.findings.filter(f => f.severity === 'error')).toHaveLength(1);
  });

  test('Solaceon Ruins ships as place rows with the room as the spot', () => {
    const r = buildBdspEncounters(input([row({ dex: 201, form: 'F', method: 'Cave', min: 14, max: 25, rates: [100], div: 'second-big-room' })], withLooks, 'bdsp-solaceon-ruins'));
    expect(r.places).toEqual(['brilliant-diamond', 'shining-pearl'].map(version => (
      { version, forme: 'unown', location: 'solaceon-ruins', kind: 'wild', appearance: 'f', spot: 'second-big-room', minLevel: 14, maxLevel: 25, rate: 100 }
    )));
    expect(r.extra).toEqual({});
  });

  test('a Backlot row ships as PokeAPI writes it for Diamond and Pearl', () => {
    const r = buildBdspEncounters(input([row({ method: 'Backlot', rates: [5] })]));
    expect(r.extra['sinnoh-route-201-area']![0]).toMatchObject({ method: 'walk', conditions: ['backlot-mentioned', 'story-progress-national-dex'], rate: 5 });
  });
});

describe('buildBdspEncounters', () => {
  test('ships a row for each game that PKHeX supports, with the method and level range', () => {
    const r = buildBdspEncounters(input([row({})]));
    expect(r.extra['sinnoh-route-201-area']).toEqual([
      { version: 'brilliant-diamond', forme: 'starly', method: 'walk', conditions: [], minLevel: 2, maxLevel: 3, rate: 40 },
      { version: 'shining-pearl', forme: 'starly', method: 'walk', conditions: [], minLevel: 2, maxLevel: 3, rate: 40 },
    ]);
    expect(r.counts).toEqual({ 'brilliant-diamond': 1, 'shining-pearl': 1 });
  });

  test('a one-game row ships for that game only', () => {
    const r = buildBdspEncounters(input([row({ dex: 399, versions: 'bd' })]));
    expect(r.extra['sinnoh-route-201-area']!.map(e => e.version)).toEqual(['brilliant-diamond']);
  });

  test('three different time rates become one row per time with a rate above zero', () => {
    const r = buildBdspEncounters(input([row({ rates: [60, 0, 50] })]));
    const rows = r.extra['sinnoh-route-201-area']!.filter(e => e.version === 'brilliant-diamond');
    expect(rows.map(e => [e.conditions, e.rate])).toEqual([[['time-morning'], 60], [['time-night'], 50]]);
  });

  test('three equal rates become one row without a condition', () => {
    const r = buildBdspEncounters(input([row({ rates: [20, 20, 20] })]));
    expect(r.extra['sinnoh-route-201-area']!.filter(e => e.version === 'brilliant-diamond')).toHaveLength(1);
    expect(r.extra['sinnoh-route-201-area']![0]!.conditions).toEqual([]);
  });

  test('radar, swarm and fishing methods map to a method and a condition', () => {
    const r = buildBdspEncounters(input([row({ method: 'Poké Radar' }), row({ method: 'Swarm' }), row({ method: 'Fish Super' })]));
    const bd = r.extra['sinnoh-route-201-area']!.filter(e => e.version === 'brilliant-diamond').map(e => [e.method, e.conditions]);
    expect(bd).toEqual([['walk', ['radar-on']], ['walk', ['swarm-yes']], ['super-rod', []]]);
  });

  test('a floor method joins by the floor and ships as walking', () => {
    const r = buildBdspEncounters(input([row({ method: '1F' })]));
    expect(r.extra['lost-tower-1f']![0]!.method).toBe('walk');
    expect(r.extra['sinnoh-route-201-area']).toBeUndefined();
  });

  test('a level list ships as its lowest to highest level and is counted', () => {
    const r = buildBdspEncounters(input([row({ min: 2, max: 4, list: true })]));
    expect(r.extra['sinnoh-route-201-area']![0]).toMatchObject({ minLevel: 2, maxLevel: 4 });
    expect(r.findings.find(f => f.check === 'bdsp:rows' && f.severity === 'report')!.message).toContain('1 rows had a level list');
  });

  test('leaves out and counts each row the data cannot back', () => {
    const r = buildBdspEncounters(input([
      row({ form: 'Q' }),
      row({ rates: [] }),
      row({ method: 'Honey Tree' }),
      row({ section: 'Elsewhere' }),
      row({ dex: 16 }),
      row({ dex: 396, max: 9 }),
      row({ dex: 399, versions: 'sp' }),
    ]));
    expect(r.extra).toEqual({});
    expect(leftOut(r)).toEqual([
      "1 rows left out: PKHeX's brilliant-diamond file has no such levels",
      "1 rows left out: PKHeX's brilliant-diamond file has no such species",
      "1 rows left out: PKHeX's shining-pearl file has no such levels",
      "2 rows left out: PKHeX's shining-pearl file has no such species",
      '1 rows left out: form row that is no look',
      '1 rows left out: method Honey Tree',
      '1 rows left out: rate that is no whole or half percent',
      '1 rows left out: section with no PokeAPI area',
    ]);
  });

  describe('the Great Marsh daily rows', () => {
    const marsh = (rows: BdspRow[]) => input(rows, {
      areas: { pages: { 'bdsp-great-marsh': { 'Changing Pokémon': ['great-marsh-area-1', 'great-marsh-area-2'] } } },
      areaNames: new Set(['great-marsh-area-1', 'great-marsh-area-2']),
    }, 'bdsp-great-marsh');
    const daily = (over: Partial<BdspRow>) => row({ section: 'Changing Pokémon', min: 2, max: 3, list: true, rates: [], other: '3/32', ...over });

    test('ship in every area at 10% with the slot and the National Pokédex condition', () => {
      const r = buildBdspEncounters(marsh([daily({}), daily({ dex: 399, other: '1/32', div: 'prenational-pokedex-only' }), daily({ dex: 396, other: '1/32', div: 'postnational-pokedex' })]));
      const bd = r.extra['great-marsh-area-2']!.filter(e => e.version === 'brilliant-diamond');
      expect(bd.map(e => [e.forme, e.conditions, e.rate, e.method])).toEqual([
        ['starly', ['great-marsh-daily-slot-3-of-32'], 10, 'walk'],
        ['bidoof', ['great-marsh-daily-slot-1-of-32', 'story-progress-before-national-dex'], 10, 'walk'],
        ['starly', ['great-marsh-daily-slot-1-of-32', 'story-progress-national-dex'], 10, 'walk'],
      ]);
      expect(r.extra['great-marsh-area-1']).toEqual(r.extra['great-marsh-area-2']);
      expect(r.counts).toEqual({ 'brilliant-diamond': 6, 'shining-pearl': 4 });
    });

    test('a row whose rate cell is no n in 32, or whose list is unknown, is an error and ships nothing', () => {
      const r = buildBdspEncounters(marsh([daily({ other: '2.5%' }), daily({ div: 'later' })]));
      expect(r.extra).toEqual({});
      expect(r.findings.filter(f => f.severity === 'error').map(f => f.check)).toEqual(['bdsp:rows', 'bdsp:rows']);
    });

    test('another section of the page keeps the whole or half percent rule', () => {
      const r = buildBdspEncounters(marsh([daily({ section: 'Area 5' })]));
      expect(r.extra).toEqual({});
    });
  });

  describe('the Honey Tree rows', () => {
    const tree = (rows: BdspRow[]) => input(rows, {
      areas: { pages: { 'bdsp-honey-tree': { '': ['sinnoh-route-206-area', 'floaroma-meadow-area'] } } },
      areaNames: new Set(['sinnoh-route-206-area', 'floaroma-meadow-area']),
    }, 'bdsp-honey-tree');
    const honey = (over: Partial<BdspRow>) => row({ method: 'Honey', min: 2, max: 3, rates: [29], div: 'normal-tree', ...over });

    test('ship in every tree area as honey-tree rows, and the Munchlax tree carries its own condition', () => {
      const r = buildBdspEncounters(tree([honey({}), honey({ rates: [11], div: 'munchlax-tree' })]));
      const bd = r.extra['floaroma-meadow-area']!.filter(e => e.version === 'brilliant-diamond');
      expect(bd.map(e => [e.forme, e.method, e.conditions, e.rate])).toEqual([
        ['starly', 'honey-tree', [], 29],
        ['starly', 'honey-tree', ['honey-tree-munchlax'], 11],
      ]);
      expect(r.extra['sinnoh-route-206-area']).toEqual(r.extra['floaroma-meadow-area']);
      expect(r.counts).toEqual({ 'brilliant-diamond': 4, 'shining-pearl': 4 });
    });

    test('the "None" row and a rate finer than a half percent are left out', () => {
      const r = buildBdspEncounters(tree([honey({ dex: 0, min: 0, max: 0, rates: [10] }), honey({ rates: [], other: '14.3%' })]));
      expect(r.extra).toEqual({});
      expect(leftOut(r)).toEqual(['1 rows left out: Honey Tree row for no Pokémon', '1 rows left out: rate that is no whole or half percent']);
    });

    test('the real tables ship whole: 15 rows per game in each of the 21 areas, at 100 less the "None" row', () => {
      const fixture = <T>(name: string): T => JSON.parse(gunzipSync(readFileSync(`tests/fixtures/pipeline/${name}.json.gz`)).toString('utf-8')) as T;
      const bulbapedia = fixture<BulbapediaData>('bulbapedia');
      const page = new Bulbapedia(bulbapedia).bdspPages().find(p => p.kind === 'honey-tree')!.rows;
      const nums = [...new Set(page.map(r => r.dex))].filter(n => n > 0);
      const names = areas.pages['bdsp-honey-tree'][''];
      const r = buildBdspEncounters({
        bulbapedia: bulbapediaOf({ 'bdsp-honey-tree': { rows: page } }),
        areas: { pages: { 'bdsp-honey-tree': { '': names } } },
        wild: fixture<BdspEncounterInput['wild']>('pkhexwild'),
        species: Object.fromEntries(nums.map(n => [`n${n}`, { num: n, formes: [`n${n}`] }])),
        roster: new Set(nums.map(n => `n${n}`)),
        areaNames: new Set(names),
        forms: {},
      });
      expect(names).toHaveLength(21);
      expect(r.counts).toEqual({ 'brilliant-diamond': 315, 'shining-pearl': 315 });
      for (const name of names) for (const version of ['brilliant-diamond', 'shining-pearl']) {
        const rows = r.extra[name]!.filter(e => e.version === version);
        const sum = (munchlax: boolean) => rows.filter(e => e.conditions.includes('honey-tree-munchlax') === munchlax).reduce((n, e) => n + e.rate, 0);
        expect([sum(false), sum(true)]).toEqual([90, 91]);
      }
      const halves = r.extra[names[0]!]!.filter(e => e.version === 'brilliant-diamond' && !Number.isInteger(e.rate)).map(e => [e.forme, e.conditions, e.rate]);
      expect(halves).toEqual([['n190', [], 5.5], ['n420', [], 7.5], ['n214', ['honey-tree-munchlax'], 3.5], ['n265', ['honey-tree-munchlax'], 11.5]]);
    });

    test('a row under no known tree is an error and ships nothing', () => {
      const r = buildBdspEncounters(tree([honey({ div: 'later' }), honey({ div: undefined })]));
      expect(r.extra).toEqual({});
      expect(r.findings.filter(f => f.severity === 'error').map(f => f.check)).toEqual(['bdsp:rows', 'bdsp:rows']);
    });
  });

  describe('a table key for a catch/div label', () => {
    const floors = (rows: BdspRow[]) => input(rows, {
      areas: { pages: { 'bdsp-sinnoh-route-201': { 'div:b1f': ['lost-tower-1f'], 'div:b2f-b3f': ['sinnoh-route-201-area', 'lost-tower-2f'], '': ['sinnoh-route-201-area'] } } },
      areaNames: new Set(['sinnoh-route-201-area', 'lost-tower-1f', 'lost-tower-2f']),
    });
    const areasOf = (r: ReturnType<typeof buildBdspEncounters>) => Object.entries(r.extra).map(([area, rows]) => [area, rows.length]);

    test('joins the rows under the label to its areas, before the section', () => {
      const r = buildBdspEncounters(floors([row({ div: 'b1f' }), row({ div: 'b2f-b3f' })]));
      expect(areasOf(r)).toEqual([['lost-tower-1f', 2], ['lost-tower-2f', 2], ['sinnoh-route-201-area', 2]]);
    });

    test('a row whose label the table does not name falls back to its section, and a row with no label too', () => {
      const r = buildBdspEncounters(floors([row({ div: 'surfing' }), row({})]));
      expect(areasOf(r)).toEqual([['sinnoh-route-201-area', 4]]);
    });
  });

  test('a Building row ships as walking', () => {
    const r = buildBdspEncounters(input([row({ method: 'Building', rates: [100] })]));
    expect(r.extra['sinnoh-route-201-area']!.map(e => [e.method, e.rate])).toEqual([['walk', 100], ['walk', 100]]);
  });

  test('a page with no table is left out whole', () => {
    const r = buildBdspEncounters(input([row({})], { areas: { pages: {} } }));
    expect(r.extra).toEqual({});
    expect(leftOut(r)[0]).toContain('page with no area mapping');
  });

  test('a species off the roster is left out', () => {
    const r = buildBdspEncounters(input([row({})], { roster: new Set(['bidoof']) }));
    expect(r.extra).toEqual({});
    expect(leftOut(r)).toEqual(['1 rows left out: forme not on the version group roster']);
  });

  test('errors on a table entry that names an unknown area or page, and on a page with no rows', () => {
    const r = buildBdspEncounters(input([], { areaNames: new Set(), areas: { pages: { 'bdsp-sinnoh-route-201': { '': ['nowhere'] }, 'bdsp-missing': {} } } }));
    const errors = r.findings.filter(f => f.severity === 'error').map(f => f.message);
    expect(errors).toEqual([
      'bdsp-sinnoh-route-201 section "" names the area nowhere, which is no PokeAPI area',
      'the table names bdsp-missing, which is no Bulbapedia page of the build',
      'bdsp-sinnoh-route-201 has no rows',
    ]);
  });
});

describe('the Grand Underground cave pages', () => {
  test('their rows are not counted as left out, as they ship as zone rows', () => {
    const r = buildBdspEncounters(input([row({ method: 'Cave' })], { areas: { pages: {} } }, 'bdsp-spacious-cave'));
    expect(leftOut(r)).toEqual([]);
    expect(r.extra).toEqual({});
  });
});
