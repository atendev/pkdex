import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { BDSP_CAVE_TITLES, bdspPageId, type BdspRow } from '../../scripts/history/bdspExtract';
import type { BulbapediaData } from '../../scripts/history/bulbapediaSource';
import type { PkhexWildData } from '../../scripts/history/pkhexWildSource';
import { buildUndergroundZones, type UndergroundZoneInput } from '../../scripts/history/undergroundZones';
import { Bulbapedia } from '../../scripts/history/bulbapedia';
import { bulbapediaOf } from './bulbapediaOf';

const root = join(import.meta.dirname, '../..');
const read = <T>(name: string) => JSON.parse(gunzipSync(readFileSync(join(root, `tests/fixtures/pipeline/${name}.json.gz`))).toString('utf-8')) as T;

const row = (dex: number, over: Partial<BdspRow> = {}): BdspRow => ({ section: 'Visible Encounters', dex, form: '', versions: 'both', method: 'Cave', min: 16, max: 63, list: false, rates: [], other: 'Varies', ...over });
const pages = (first: BdspRow[]) => bulbapediaOf(Object.fromEntries(BDSP_CAVE_TITLES.map((title, i) => [bdspPageId(title), { rows: i === 0 ? first : [row(41)], levels: [[1, 7, 12]] }])));
const input = (first: BdspRow[], over: Partial<UndergroundZoneInput> = {}): UndergroundZoneInput => ({
  bulbapedia: pages(first),
  wild: { underground: { bd: [41, 422], sp: [41] } } as PkhexWildData,
  species: { zubat: { num: 41, formes: ['zubat'] }, shellos: { num: 422, formes: ['shellos'] } },
  roster: new Set(['zubat', 'shellos']),
  ...over,
});
const errors = (r: ReturnType<typeof buildUndergroundZones>) => r.findings.filter(f => f.severity === 'error').map(f => `${f.check}: ${f.message}`);

describe('buildUndergroundZones', () => {
  test('ships one row per game, forme and cave, with a rare spawn in a row of its own', () => {
    const r = buildUndergroundZones(input([row(41), row(41, { section: 'Rare Spawns', rates: [20] }), row(422, { versions: 'bd' })]));
    expect(errors(r)).toEqual([]);
    expect(r.zones.shellos).toEqual([{ version: 'brilliant-diamond', forme: 'shellos', kind: 'grand-underground', zone: 'spacious-cave' }]);
    expect(r.zones.zubat!.filter(z => z.zone === 'spacious-cave').map(z => [z.version, z.rare])).toEqual([['brilliant-diamond', undefined], ['brilliant-diamond', true], ['shining-pearl', undefined], ['shining-pearl', true]]);
    expect(r.counts).toEqual({ 'brilliant-diamond': 20, 'shining-pearl': 19 });
  });

  test('carries the objective that adds a spawn and a rare spawn\'s share', () => {
    const r = buildUndergroundZones(input([row(41, { div: 'strength' }), row(41, { section: 'Rare Spawns', rates: [20] }), row(422, { versions: 'bd' })]));
    expect(r.zones.zubat!.filter(z => z.zone === 'spacious-cave' && z.version === 'brilliant-diamond')).toEqual([
      { version: 'brilliant-diamond', forme: 'zubat', kind: 'grand-underground', zone: 'spacious-cave', unlock: { move: 'strength' } },
      { version: 'brilliant-diamond', forme: 'zubat', kind: 'grand-underground', zone: 'spacious-cave', rare: true, rareShare: 20 },
    ]);
  });

  test('a species set that differs from the file either way, a form row, an empty page and a species off the roster are errors', () => {
    expect(errors(buildUndergroundZones(input([row(41)])))).toEqual(["bdsp:zones-pkhex: brilliant-diamond: PKHeX's underground file names #422, which no cave page lists"]);
    expect(errors(buildUndergroundZones(input([row(422)])))).toEqual(["bdsp:zones-pkhex: shining-pearl: the cave pages name #422, which PKHeX's underground file lacks"]);
    expect(errors(buildUndergroundZones(input([row(422, { versions: 'bd', form: 'East' })])))).toContain('bdsp:zones-rows: bdsp-spacious-cave has a form row for 422');
    expect(errors(buildUndergroundZones(input([])))).toContain('bdsp:zones-rows: bdsp-spacious-cave has no rows');
    expect(errors(buildUndergroundZones(input([row(422, { versions: 'bd' })], { roster: new Set(['zubat']) })))).toEqual(['bdsp:zones-roster: bdsp-spacious-cave: #422 has no base forme on the version group roster']);
  });

  test('the committed pages and files give 1,572 rows for 203 species with no error', () => {
    const extracts = read<BulbapediaData>('bulbapedia');
    const wild = read<PkhexWildData>('pkhexwild');
    const bulbapedia = new Bulbapedia(extracts);
    const nums = [...new Set(bulbapedia.bdspCaves().flatMap(cave => cave.rows.map(r => r.dex)))];
    const species = Object.fromEntries(nums.map(num => [`s${num}`, { num, formes: [`s${num}`] }]));
    const r = buildUndergroundZones({ bulbapedia, wild, species, roster: new Set(Object.keys(species)) });
    expect(errors(r)).toEqual([]);
    expect(r.counts).toEqual({ 'brilliant-diamond': 782, 'shining-pearl': 790 });
    expect(Object.keys(r.zones)).toHaveLength(203);
  });
});
