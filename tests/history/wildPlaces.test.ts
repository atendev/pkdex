import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Serebii, SerebiiNamesSchema } from '../../scripts/history/serebii';
import { extractPlaces, parsePlace, parsePlaceMap, PLACE_FOLDERS, PLACE_PAGES, type SerebiiData, type SerebiiPlace } from '../../scripts/history/serebiiSource';
import type { PkhexWildData } from '../../scripts/history/pkhexWildSource';
import { buildWildPlaces } from '../../scripts/history/wildPlaces';
import { WildPlaceSchema } from '../../scripts/schema/world';
import { toId } from '../../scripts/ids/toId';

const root = join(import.meta.dirname, '../..');
const read = <T>(name: string) => JSON.parse(gunzipSync(readFileSync(join(root, `tests/fixtures/pipeline/${name}.json.gz`))).toString('utf-8')) as T;
const fixture = read<SerebiiData>('serebii');
const names = SerebiiNamesSchema.parse(JSON.parse(readFileSync(join(root, 'tables/serebii-names.json'), 'utf-8')));

/** One filter cell: the key is the national number and the form number side by side, the icon the page's own sprite. */
const cellOf = (key: string, icon: string) => `<td width="16%" align="center"><a href="#id=${key}" onclick="return pokeToggle(${key},this)"><img src="/pokedex-sv/icon/${icon}.png" height="32" alt="x" loading="lazy" /><br />Shown Name</a></td>`;
const fixedOf = (sprites: [string, number][]) =>
  `<table class="trainer" align="center"><tr><td class="interact" colspan="6">Fixed Spawns</td></tr><tr><tr>${sprites.map(([s]) => `<td><a href="/pokedex-sv/shown"><img src="/scarletviolet/pokemon/new/small/${s}.png" class="wildsprite" alt="Shown Name" /></a></td>`).join('')}</tr>`
  + `<tr>${sprites.map(() => '<td class="name">Shown Name</td>').join('')}</tr><tr>${sprites.map(([, l]) => `<td class="type"><b>Level</b><br />${l}</td>`).join('')}</tr></table>`;
const teraOf = (sprites: [string, number][]) =>
  `<table class="trainer" align="center"><tr><td class="interact" colspan="4">Wild Tera Type Battles</td></tr><tr><tr>${sprites.map(([s]) => `<td class="pkmn"><a href="/pokedex-sv/shown"><img src="/scarletviolet/pokemon/new/${s}.png" class="sixsprite" /></a></td>`).join('')}</tr>`
  + `<tr>${sprites.map(([, l]) => `<td ><b>Level</b><br  />Lv. ${l}`).join('')}</tr></table>`;
/** A page's map: markers with layers, and which markers each filter key owns. */
const mapOf = (markers: [number, string][], filter: [string, number[]][]) =>
  `<script>var pmarkers = [\n${markers.map(([id, layer]) => `{ coords: [1, 2, 3], icon: x, tableID: ${id}, layer: ${layer} }, `).join('\n')}\n];var pokeFilter = {\n${filter.map(([k, ids]) => `${k}: { tableIDs: [ ${ids.join(', ')} ] }, `).join('\n')}\n};\n</script>`;
const MAP = mapOf([[1, 'layPokeball'], [2, 'layPokeball'], [3, 'layScarlet'], [4, 'layViolet'], [5, 'laySymbol']], [['250', [1]], ['10', [2]], ['1281', [2]], ['1910', [3, 5]], ['1980', [4]], ['5850', [2, 5]]]);
const page = (cells: string[], extra = '') => `<html>${MAP}<table id="pokefilter"><tr>${cells.join('')}</tr></table><div id="table-popup"></div>${extra}<p><a name="trainers"></a></p></html>`;

describe('parsePlace', () => {
  test('reads the species list with the form numbers, and the fixed spawns and Tera battles with their levels, and keeps no name', () => {
    const html = page(
      [cellOf('250', '025'), cellOf('1281', '128-p'), cellOf('66418', '664'), cellOf('10', '001')],
      fixedOf([['056', 15], ['056', 15], ['056', 25], ['194-p', 20]]) + teraOf([['324', 28], ['978-s', 50]]),
    );
    const place = parsePlace(html, 'paldea/x', 'paldea', 'x');
    expect(place.wild).toEqual([
      { dex: 1, form: 0, tag: '' }, { dex: 25, form: 0, tag: '' }, { dex: 128, form: 1, tag: 'p' }, { dex: 664, form: 18, tag: '' },
    ]);
    expect(place.fixed).toEqual([{ dex: 56, tag: '', level: 15 }, { dex: 56, tag: '', level: 25 }, { dex: 194, tag: 'p', level: 20 }]);
    expect(place.tera).toEqual([{ dex: 324, tag: '', level: 28 }, { dex: 978, tag: 's', level: 50 }]);
    expect(JSON.stringify(place)).not.toContain('Shown');
  });

  test('a page with no map or lists, such as a town, holds none', () => {
    expect(parsePlace('<html><p>A town.</p></html>', 'kitakami/town', 'kitakami', 'town')).toEqual({ page: 'kitakami', area: 'town', wild: [], fixed: [], tera: [] });
  });

  test('a section with another number of sprites and levels, a level out of range and a key that does not start with its number fail', () => {
    const bad = (html: string) => () => parsePlace(html, 'paldea/x', 'paldea', 'x');
    expect(bad(page([], fixedOf([['056', 15]]).replace('<b>Level</b><br />15</td>', '</td>')))).toThrow('1 sprites but 0 levels');
    expect(bad(page([], fixedOf([['056', 101]])))).toThrow('the level is "101", outside 1 to 100');
    expect(bad(page([cellOf('2500', '025')]))).toThrow('the filter key does not start with');
  });
});

describe('parsePlaceMap', () => {
  test('a national number is exclusive to a version when only that version\'s layer holds it', () => {
    expect(parsePlaceMap(page([]), 'x')).toEqual({ scarlet: [191], violet: [198] });
    expect(parsePlaceMap('<html></html>', 'x')).toBeUndefined();
  });

  test('a number in a standard layer as well is not exclusive, and the number of a five-digit key is its first three digits', () => {
    const html = `<html>${mapOf([[1, 'layPokeball'], [2, 'layScarlet'], [3, 'layScarlet']], [['1910', [1, 2]], ['1980', [3]], ['66418', [3]]])}</html>`;
    expect(parsePlaceMap(html, 'x')).toEqual({ scarlet: [198, 664], violet: [] });
  });
});

describe('extractPlaces', () => {
  const all = (html: (folder: string, slug: string) => string) => Object.fromEntries(PLACE_FOLDERS.flatMap(f => PLACE_PAGES[f].map(s => [`${f}/${s}`, html(f, s)] as const)));

  test('reads every page of every map, hashes each map, and fails on a missing page or a map whose pages disagree on the version split', () => {
    const hashes: Record<string, string> = {};
    const { places, placeVersions } = extractPlaces(all(() => page([cellOf('250', '025')])), hashes);
    expect(places).toHaveLength(75);
    expect(Object.keys(hashes)).toEqual(['places/paldea', 'places/kitakami', 'places/terarium']);
    expect(placeVersions.paldea).toEqual({ scarlet: [191], violet: [198] });
    expect(() => extractPlaces({ ...all(() => page([])), 'paldea/alfornada': undefined as never }, {})).toThrow('paldea/alfornada: is missing');
    const split = all(() => page([]));
    split['paldea/artazon'] = page([]).replace('layScarlet', 'layPokeball');
    expect(() => extractPlaces(split, {})).toThrow('paldea/artazon: has a version split that differs');
    expect(extractPlaces({}, {}).places).toEqual([]);
  });

  test('the committed fixture holds the 75 pages with their joins, and each map\'s hash is kept', () => {
    expect(fixture.places).toHaveLength(75);
    for (const f of PLACE_FOLDERS) {
      expect(fixture.places.filter(p => p.page === f).map(p => p.area)).toEqual(PLACE_PAGES[f].map(s => toId(s.replace(/[^a-z0-9]/g, '')).replace(/-/g, '')));
      expect(fixture.pages[`places/${f}`]).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(fixture.places.reduce((n, p) => n + p.wild.length, 0)).toBe(2416);
    expect(fixture.placeVersions.paldea.scarlet).toHaveLength(19);
    expect(fixture.placeVersions.paldea.violet).toHaveLength(19);
  });
});

const place = (over: Partial<SerebiiPlace> = {}): SerebiiPlace => ({ page: 'paldea', area: 'paldeasouthprovinceareaone', wild: [], fixed: [], tera: [], ...over });
const data = (places: SerebiiPlace[], versions = { scarlet: [191], violet: [198] }): SerebiiData => ({
  ...fixture, places, placeVersions: { paldea: versions, kitakami: { scarlet: [], violet: [] }, terarium: { scarlet: [], violet: [] } },
});
const species = {
  pikachu: { num: 25, formes: ['pikachu'] }, sunkern: { num: 191, formes: ['sunkern'] }, murkrow: { num: 198, formes: ['murkrow'] },
  tauros: { num: 128, formes: ['tauros', 'tauros-paldea-combat', 'tauros-paldea-blaze'] }, deerling: { num: 585, formes: ['deerling'] },
  wooper: { num: 194, formes: ['wooper', 'wooper-paldea'] },
};
const pkhexMap = { entries: [
  { forme: 'tauros', national: 128, form: 0 }, { forme: 'tauros-paldea-combat', national: 128, form: 1 }, { forme: 'tauros-paldea-blaze', national: 128, form: 2 },
  { forme: 'wooper', national: 194, form: 0 }, { forme: 'wooper-paldea', national: 194, form: 1 },
] };
const rosters = { 'scarlet-violet': { formes: { present: ['pikachu', 'sunkern', 'murkrow', 'tauros', 'tauros-paldea-combat', 'deerling', 'wooper', 'wooper-paldea'] } } };
const file = (rows: number[][]): PkhexWildData => ({ repo: '', commit: '', files: {}, underground: { bd: [], sp: [] }, fixed: [], slots: { x: [], y: [], or: [], as: [], sn: [], mn: [], us: [], um: [] }, games: { sv: { areas: 1, slots: 1, rows: rows.map(r => [...r, 1, 1]) } } as never });
const FILE = file([[25, 0], [191, 0], [198, 0], [128, 0], [128, 1], [194, 0], [194, 1], [585, 1]]);
const LOCATIONS = new Set(['paldea-south-province-area-one', 'los-platos']);
const entry = (forme: string) => ({ forme, reason: 'test' });
const table = {
  ...names,
  placeForms: { '128:1': entry('tauros-paldea-combat'), '585:1': entry('deerling'), '585:2': entry('deerling'), '585:3': entry('deerling') },
  placeTags: { '194-p': entry('wooper-paldea') },
};
const build = (d: SerebiiData, over: Partial<Parameters<typeof buildWildPlaces>[0]> = {}) =>
  buildWildPlaces({ serebii: new Serebii(d, table, []), wild: FILE, pkhexMap, species, rosters, locations: LOCATIONS, allows: () => false, ...over });
const errors = (r: ReturnType<typeof build>) => r.findings.filter(f => f.severity === 'error' && !f.message.includes('area pages, not')).map(f => `${f.check}: ${f.message}`);
const warns = (r: ReturnType<typeof build>) => r.findings.filter(f => f.severity === 'warn').map(f => `${f.check}: ${f.message}`);

describe('buildWildPlaces', () => {
  const area = place({
    wild: [{ dex: 25, form: 0, tag: '' }, { dex: 191, form: 0, tag: '' }, { dex: 198, form: 0, tag: '' }, { dex: 128, form: 1, tag: 'p' }, { dex: 585, form: 1, tag: 's' }],
    fixed: [{ dex: 194, tag: 'p', level: 20 }, { dex: 25, tag: '', level: 12 }],
    tera: [{ dex: 25, tag: '', level: 30 }],
  });

  test('a row for both games, one game for a version-exclusive species, the form the page names, and a level only for a fixed spawn or a Tera battle', () => {
    const r = build(data([area]));
    expect(errors(r).filter(e => !e.includes('which no'))).toEqual([]);
    expect(r.places.pikachu).toEqual([
      { version: 'scarlet', forme: 'pikachu', location: 'paldea-south-province-area-one', kind: 'wild' },
      { version: 'scarlet', forme: 'pikachu', location: 'paldea-south-province-area-one', kind: 'fixed', level: 12 },
      { version: 'scarlet', forme: 'pikachu', location: 'paldea-south-province-area-one', kind: 'tera', level: 30 },
      { version: 'violet', forme: 'pikachu', location: 'paldea-south-province-area-one', kind: 'wild' },
      { version: 'violet', forme: 'pikachu', location: 'paldea-south-province-area-one', kind: 'fixed', level: 12 },
      { version: 'violet', forme: 'pikachu', location: 'paldea-south-province-area-one', kind: 'tera', level: 30 },
    ]);
    expect(r.places.sunkern!.map(x => x.version)).toEqual(['scarlet']);
    expect(r.places.murkrow!.map(x => x.version)).toEqual(['violet']);
    expect(r.places['tauros-paldea-combat']!.map(x => x.forme)).toEqual(['tauros-paldea-combat', 'tauros-paldea-combat']);
    expect(r.places['wooper-paldea']!.map(x => `${x.kind}:${x.level}`)).toEqual(['fixed:20', 'fixed:20']);
    expect(r.places.deerling).toHaveLength(2);
    expect(r.counts).toEqual({ scarlet: 7, violet: 7 });
    for (const rows of Object.values(r.places)) for (const row of rows) expect(WildPlaceSchema.safeParse(row).success).toBe(true);
  });

  test('colours of one forme are one row, and a page joins to its location with or without the paldea prefix', () => {
    const r = build(data([place({ area: 'losplatos', wild: [{ dex: 585, form: 1, tag: 's' }, { dex: 585, form: 2, tag: 'a' }, { dex: 585, form: 3, tag: 'w' }] })]));
    expect(errors(r).filter(e => !e.includes('which no'))).toEqual([]);
    expect(r.places.deerling!.map(x => `${x.version}/${x.location}`)).toEqual(['scarlet/los-platos', 'violet/los-platos']);
  });

  test('PKHeX wins: a wild species the file lacks gets no wild row, and is a warning until a conflict entry excuses it', () => {
    const lacks = build(data([area]), { wild: file([[191, 0], [198, 0], [128, 0], [128, 1], [194, 0], [194, 1], [585, 1]]) });
    expect(lacks.places.pikachu!.map(x => x.kind)).not.toContain('wild');
    expect(lacks.places.pikachu!.filter(x => x.kind === 'fixed')).toHaveLength(2);
    expect(warns(lacks)).toEqual(["serebii:places-pkhex: forme:pikachu:places:scarlet-violet: the page lists pikachu at paldea-south-province-area-one, PKHeX's Paldea wild file has no species 25. PKHeX is used and the row is left out: record it in exceptions/history-conflicts.json"]);
    const excused = build(data([area]), { wild: file([[191, 0], [198, 0], [128, 0], [128, 1], [194, 0], [194, 1], [585, 1]]), allows: key => key === 'forme:pikachu:places:scarlet-violet' });
    expect(warns(excused)).toEqual([]);
    expect(excused.places.pikachu!.map(x => x.kind)).not.toContain('wild');
    const form = build(data([area]), { wild: file([[25, 0], [191, 0], [198, 0], [128, 0], [194, 0], [194, 1], [585, 1]]) });
    expect(warns(form).join('\n')).toContain('has no (128, form 1)');
  });

  test('a forme off the roster is left out and a warning, and nothing is guessed for a name, a form, a location or an unused entry', () => {
    expect(warns(build(data([area]), { rosters: { 'scarlet-violet': { formes: { present: ['sunkern', 'murkrow'] } } } })).join('\n')).toContain('forme:pikachu:places:scarlet-violet: the page lists pikachu at paldea-south-province-area-one, which is not on the scarlet-violet forme roster');
    expect(errors(build(data([place({ wild: [{ dex: 999, form: 0, tag: '' }] })]))).join('\n')).toContain('national number 999 is no pkdex species');
    expect(errors(build(data([place({ wild: [{ dex: 25, form: 7, tag: 'x' }] })]))).join('\n')).toContain('25:7 has no entry in tables/serebii-names.json');
    expect(errors(build(data([place({ fixed: [{ dex: 25, tag: 'x', level: 5 }] })]))).join('\n')).toContain('25-x has no entry in tables/serebii-names.json');
    expect(errors(build(data([place({ area: 'nowhere', wild: [{ dex: 25, form: 0, tag: '' }] })]))).join('\n')).toContain('the page "nowhere" joins to no PokeAPI location');
    const stale = build(data([place({ wild: [{ dex: 25, form: 0, tag: '' }] })])).findings.filter(f => f.check === 'serebii:places-names').map(f => f.message);
    expect(stale).toContain('tables/serebii-names.json placeForms has 128:1, which no area page lists');
    expect(stale).toContain('tables/serebii-names.json placeTags has 194-p, which no fixed spawn or Tera battle lists');
    const wrong = { ...table, placeForms: { '194:1': { forme: 'tauros', reason: 'test' } } };
    expect(errors(build(data([place({ wild: [{ dex: 194, form: 1, tag: 'p' }] })]), { serebii: new Serebii(data([place({ wild: [{ dex: 194, form: 1, tag: 'p' }] })]), wrong, []) })).join('\n')).toContain('194:1 maps to tauros, which is no forme of wooper');
  });

  test('a map with another number of pages is an error', () => {
    expect(build(data([area])).findings.some(f => f.check === 'serebii:places-rows' && f.message === 'the paldea map has 1 area pages, not 50')).toBe(true);
  });

  test('the committed names table has a reason and a forme for every entry, and the fixture\'s forms are all covered', () => {
    for (const entry of [...Object.values(names.placeForms), ...Object.values(names.placeTags)]) expect(entry.reason.length).toBeGreaterThan(10);
    const used = new Set<string>();
    for (const p of fixture.places) {
      for (const m of p.wild) if (m.form !== 0) used.add(`${m.dex}:${m.form}`);
      for (const m of [...p.fixed, ...p.tera]) if (m.tag !== '') used.add(`${m.dex}-${m.tag}`);
    }
    expect([...used].filter(k => !(k in names.placeForms) && !(k in names.placeTags)).sort()).toEqual([]);
  });
});
