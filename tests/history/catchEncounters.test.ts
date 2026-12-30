import { describe, expect, test } from 'bun:test';
import { buildCatchEncounters, type CatchEncounterInput } from '../../scripts/history/catchEncounters';
import { extractCatch } from '../../scripts/history/catchExtract';
import { decodeSlots } from '../../scripts/history/pkhexWildSource';
import type { RawLocation } from '../../scripts/pipeline/rawTypes';

const page = (lines: string[]) => extractCatch(['===Generation VI===', ...lines].join('\n')).rows;
const entry = (dex: string, method: string, levels: string, rate: string) => `{{catch/entryoras|${dex}|Name|yes|yes|${method}|${levels}|${rate}|type1=Dark}}`;

const location = (rows: [species: string, method: string][]) => ({
  name: 'hoenn-route-103', locationnames: [{ name: 'Hoenn Route 103' }],
  locationareas: [{
    name: 'hoenn-route-103-area',
    encounters: rows.map(([name, method]) => ({ version: { name: 'omega-ruby' }, pokemon: { name }, min_level: 2, max_level: 3, encounterslot: { rarity: 40, encountermethod: { name: method } }, encounterconditionvaluemaps: [] })),
  }],
}) as unknown as RawLocation;

const input = (lines: string[], pokeapi: [string, string][] = []): CatchEncounterInput => ({
  pages: [{ title: 'Hoenn Route 103', rows: page(lines) }],
  rawLocations: [location(pokeapi)],
  wild: { slots: { x: [], y: [], or: [[7, 261, 0, 2, 3], [7, 263, 0, 2, 3]], as: [], sn: [], mn: [], us: [], um: [] } } as unknown as CatchEncounterInput['wild'],
  locationNumbers: { 'omega-ruby': { 7: 'hoenn-route-103' } },
  species: { poochyena: { num: 261, formes: ['poochyena'] }, zigzagoon: { num: 263, formes: ['zigzagoon'] } },
  rosters: { 'omega-ruby': new Set(['poochyena', 'zigzagoon']), 'alpha-sapphire': new Set(['poochyena', 'zigzagoon']) },
  forms: {},
});

const rowsOf = (i: CatchEncounterInput) => buildCatchEncounters(i).extra['hoenn-route-103-area'] ?? [];

describe('extractCatch', () => {
  test('keeps numbers, the method and the kind of label above a row', () => {
    expect(page(['{{catch/div|land|Exclusively as {{color2|000|DexNav#Hidden Pokémon|hidden Pokémon}}}}', entry('041', 'Cave', '5, 7', '??%')])[0]).toMatchObject({
      dex: '41', method: 'Cave', minLevel: 5, maxLevel: 7, rates: [], list: 'other-encounter', games: [true, true],
    });
  });

  test('reads a day and a night rate, with a dash for none', () => {
    const [row] = page(['{{Catch/entry7|734|Yungoos|yes|no|Grass|2-3|30%|-|type1=Normal}}']);
    expect(row).toMatchObject({ rates: [30, 0], games: [true, false] });
  });
});

describe('buildCatchEncounters', () => {
  test('fills a spot PokeAPI has no row for, and only where PKHeX has the species and levels at the location', () => {
    expect(rowsOf(input([entry('261', 'Grass', '2-3', '40%'), entry('263', 'Grass', '2-9', '40%')]))).toEqual([
      { version: 'omega-ruby', forme: 'poochyena', method: 'walk', conditions: [], minLevel: 2, maxLevel: 3, rate: 40 },
    ]);
  });

  test("PokeAPI's row stays, and a species it lacks is reported", () => {
    const result = buildCatchEncounters(input([entry('261', 'Grass', '2-3', '40%'), entry('263', 'Grass', '2-3', '40%')], [['poochyena', 'walk']]));
    expect(result.extra).toEqual({});
    expect(result.findings.filter(f => f.check === 'catch:difference').map(f => f.message)).toEqual([
      'omega-ruby hoenn-route-103-area walk: the page lists zigzagoon, which PokeAPI does not',
    ]);
  });

  test('levels, rates and species only PokeAPI has are reported', () => {
    const result = buildCatchEncounters(input([entry('261', 'Grass', '2-4', '30%')], [['poochyena', 'walk'], ['zigzagoon', 'walk']]));
    expect(result.findings.filter(f => f.check === 'catch:difference').map(f => f.message.split(': ')[1])).toEqual([
      'poochyena is levels 2-4 on the page and 2-3 in PokeAPI',
      'poochyena has rate 30 on the page and 40 in PokeAPI',
      'PokeAPI lists zigzagoon, which the page does not',
    ]);
  });

  test('a day rate and a night rate are compared time by time', () => {
    const day = '{{catch/entry7|261|Name|yes|yes|Grass|2-3|40%|-|type1=Dark}}';
    const i = input([day], [['poochyena', 'walk']]);
    const sun = { ...i, pages: [{ title: 'Hoenn Route 103', rows: page([day]).map(r => ({ ...r, template: 'entryoras' as const })) }] };
    expect(buildCatchEncounters(sun).findings.filter(f => f.check === 'catch:difference').map(f => f.message.split(': ')[1])).toEqual([
      'poochyena has rate day 40, night 0 on the page and 40 in PokeAPI',
    ]);
  });

  test('two tables of one spot that add up past 100 are left out', () => {
    const table = [entry('261', 'Grass', '2-3', '60%'), '{{catch/div|land|Second field}}', entry('263', 'Grass', '2-3', '60%')];
    expect(rowsOf(input(table))).toEqual([]);
  });
});

describe('decodeSlots', () => {
  test('keys each pair by the location of its area and skips unused slots', () => {
    const bytes = new Uint8Array([0x61, 0x6f, 1, 0, 12, 0, 0, 0, 24, 0, 0, 0, 7, 0, 0, 0, 5, 1, 2, 3, 0, 0, 0, 0]);
    expect(decodeSlots('or', bytes)).toEqual([[7, 261, 0, 2, 3]]);
  });
});
