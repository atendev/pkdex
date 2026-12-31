import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Serebii, SerebiiNamesSchema, ZONE_PAGES } from '../../scripts/history/serebii';
import type { SerebiiData } from '../../scripts/history/serebiiSource';
import type { PkhexWildData } from '../../scripts/history/pkhexWildSource';
import { buildWildZones, mergeWildZones } from '../../scripts/history/wildZones';

const root = join(import.meta.dirname, '../..');
const read = <T>(name: string) => JSON.parse(gunzipSync(readFileSync(join(root, `tests/fixtures/pipeline/${name}.json.gz`))).toString('utf-8')) as T;
const fixture = read<SerebiiData>('serebii');
const names = SerebiiNamesSchema.parse(JSON.parse(readFileSync(join(root, 'tables/serebii-names.json'), 'utf-8')));

const small = (over: Partial<SerebiiData> = {}): SerebiiData => ({
  site: 'https://www.serebii.net', retrieved: '2026-12-10', pages: {}, heldItems: { bdsp: [], sv: [], swsh: [] }, champions: { moves: [], updated: [], species: [] }, places: [], placeVersions: { paldea: { scarlet: [], violet: [] }, kitakami: { scarlet: [], violet: [] }, terarium: { scarlet: [], violet: [] } },
  za: { zones: Array.from({ length: ZONE_PAGES.za.zones }, (_, i) => ({ zone: String(i + 1), species: i === 0 ? ['pikachu', 'vivillon', 'growlithe'] : ['pidgey'] })) },
  arceus: { moves: [], mastery: [], crit: [], drops: { rows: [], tiers: [] }, effects: [], styles: [], moveEffects: [], outbreaks: ['obsidianfieldlands', 'crimsonmirelands', 'cobaltcoastlands', 'coronethighlands', 'alabastericelands'].map((zone, i) => ({ zone, species: i === 0 ? ['growlithe', 'pikachu'] : ['pikachu'] })) },
  ...over,
});
const wild = (za: number[][], la: number[][]): PkhexWildData => ({ repo: '', commit: '', files: {}, underground: { bd: [], sp: [] }, fixed: [], slots: { x: [], y: [], or: [], as: [], sn: [], mn: [], us: [], um: [] }, games: { za: { areas: 1, slots: 1, rows: za as never }, la: { areas: 1, slots: 1, rows: la as never } } as never });
const species = {
  pikachu: { num: 25, formes: ['pikachu'] }, pidgey: { num: 16, formes: ['pidgey'] }, vivillon: { num: 666, formes: ['vivillon', 'vivillon-fancy'] },
  growlithe: { num: 58, formes: ['growlithe', 'growlithe-hisui'] },
};
const rosters = {
  'legends-za': { formes: { present: ['pikachu', 'pidgey', 'vivillon', 'vivillon-fancy', 'growlithe'] } },
  'legends-arceus': { formes: { present: ['pikachu', 'growlithe-hisui'] } },
};
const files = wild([[25, 0, 5, 9], [16, 0, 3, 6], [666, 18, 5, 9], [58, 0, 5, 9]], [[25, 0, 10, 20], [58, 1, 10, 20]]);
const build = (d = small(), over: Partial<Parameters<typeof buildWildZones>[0]> = {}) => buildWildZones({ serebii: new Serebii(d, names, []), wild: files, species, rosters, ...over });
const errors = (r: ReturnType<typeof build>) => r.findings.filter(f => f.severity === 'error').map(f => `${f.check}: ${f.message}`);

describe('buildWildZones', () => {
  test('places each species on its base forme, a Hisuian-only species on its one roster forme, and leaves an ambiguous one out', () => {
    const r = build();
    expect(errors(r)).toEqual([]);
    expect(r.zones.pikachu).toEqual([
      { version: 'legends-za', forme: 'pikachu', kind: 'wild-zone', zone: 'wild-zone-1' },
      ...['alabaster-icelands', 'cobalt-coastlands', 'coronet-highlands', 'crimson-mirelands', 'obsidian-fieldlands'].map(zone => ({ version: 'legends-arceus', forme: 'pikachu', kind: 'mass-outbreak' as const, zone })),
    ]);
    expect(r.zones['growlithe-hisui']).toEqual([{ version: 'legends-arceus', forme: 'growlithe-hisui', kind: 'mass-outbreak', zone: 'obsidian-fieldlands' }]);
    expect(r.zones.growlithe).toEqual([{ version: 'legends-za', forme: 'growlithe', kind: 'wild-zone', zone: 'wild-zone-1' }]);
    expect(r.zones.vivillon).toBeUndefined();
    expect(r.findings.map(f => f.message).join('\n')).toContain('za: vivillon in wild-zone-1 (the roster has vivillon, vivillon-fancy');
    expect(r.counts['legends-arceus']).toBe(6);
  });

  test('zone ids sort by number, not by text', () => {
    const d = small({ za: { zones: Array.from({ length: ZONE_PAGES.za.zones }, (_, i) => ({ zone: String(i + 1), species: ['pidgey'] })) } });
    expect(build(d).zones.pidgey!.map(z => z.zone).slice(0, 3)).toEqual(['wild-zone-1', 'wild-zone-2', 'wild-zone-3']);
    expect(build(d).zones.pidgey!.map(z => z.zone)[9]).toBe('wild-zone-10');
  });

  test('a species that PKHeX does not list, an unknown species, an unmapped area, a species twice in a zone and a list of another length are errors', () => {
    expect(errors(build(small(), { wild: wild([[16, 0, 3, 6], [58, 0, 5, 9]], [[25, 0, 10, 20], [58, 1, 10, 20]]) })).join('\n')).toContain("za: pikachu (#25) in wild-zone-1 is not in PKHeX's za wild file");
    const unknown = small(); unknown.za.zones[1]!.species = ['nobody'];
    expect(errors(build(unknown)).join('\n')).toContain('"nobody" in wild-zone-2 is no pkdex species');
    const area = small(); area.arceus.outbreaks[0]!.zone = 'nowhere';
    expect(errors(build(area)).join('\n')).toContain('the area "nowhere" has no id in tables/serebii-names.json');
    expect(errors(build(small({ za: { zones: small().za.zones.slice(1) } }))).join('\n')).toContain('the za zone list has 19 zones, not 20');
    const twice = small(); twice.za.zones[1]!.species = ['pidgey', 'pidgey'];
    expect(errors(build(twice))).toEqual(['serebii:zones-rows: legends-za/pidgey/wild-zone-2 is listed twice']);
  });

  test('the committed names table names every area of the fixture, and the lists have the length the checks expect', () => {
    expect(Object.keys(names.zones).sort()).toEqual(fixture.arceus.outbreaks.map(z => z.zone).sort());
    expect(fixture.za.zones).toHaveLength(ZONE_PAGES.za.zones);
    expect(fixture.arceus.outbreaks).toHaveLength(ZONE_PAGES.arceus.zones);
    expect(new Set(fixture.za.zones.flatMap(z => z.species)).size).toBe(171);
    expect(new Set(fixture.arceus.outbreaks.flatMap(z => z.species)).size).toBe(148);
  });
});

describe('mergeWildZones', () => {
  test("keeps the first set's rows ahead and the formes in ID order", () => {
    const zone = (forme: string, id: string) => ({ version: 'v', forme, kind: 'wild-zone' as const, zone: id });
    const merged = mergeWildZones({ pikachu: [zone('pikachu', 'b')] }, { abra: [zone('abra', 'c')], pikachu: [zone('pikachu', 'a')] });
    expect(Object.keys(merged)).toEqual(['abra', 'pikachu']);
    expect(merged.pikachu!.map(z => z.zone)).toEqual(['b', 'a']);
  });
});
