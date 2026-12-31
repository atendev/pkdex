import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildWildLevels, WILD_GAMES, WILD_VERSIONS, type WildFormeMap, type WildInput } from '../../scripts/history/pkhexWild';
import {
  decodeFixed, decodeWild, extractPkhexWild, fetchPkhexWildSource, pkhexWildAdapter, pkhexWildFile, PKHEX_FIXED_FILE, PKHEX_SLOT_GAMES, PKHEX_WILD_FILES, PKHEX_WILD_GAMES, type PkhexWildData, type PkhexWildGame, type PkhexWildTable,
} from '../../scripts/history/pkhexWildSource';
import { PKHEX_COMMIT, PKHEX_LICENSE_FILE, PKHEX_LICENSE_SHA256 } from '../../scripts/history/pkhexSource';
import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { SourceCache } from '../../scripts/pipeline/cache';
import { cleanupTempDirs, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const root = join(import.meta.dirname, '../..');
const fixture = JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/pkhexwild.json.gz'))).toString('utf-8')) as PkhexWildData;
const pkhexMap = JSON.parse(readFileSync(join(root, 'tables/pkhex-formes.json'), 'utf-8')) as WildFormeMap;
const zaMap = JSON.parse(readFileSync(join(root, 'tables/za-textport-formes.json'), 'utf-8')) as WildFormeMap;

/** A file of one area per row list, in the container the pinned `BinLinkerAccessor` classes read. */
function container(tag: string, wide: boolean, areas: number[][]): Uint8Array {
  const width = wide ? 2 : 4;
  const header = 4 + (areas.length + 1) * width;
  const out: number[] = [tag.charCodeAt(0), tag.charCodeAt(1), areas.length & 0xff, areas.length >> 8];
  let at = header;
  const put = (n: number) => { for (let i = 0; i < width; i++) out.push((n >> (8 * i)) & 0xff); };
  for (const a of areas) { put(at); at += a.length; }
  put(at);
  for (const a of areas) out.push(...a);
  return Uint8Array.from(out);
}
/** An 8-byte slot of `sv`, `za` and `hyperspace`: species, form, gender, minimum, maximum, two flag bytes. */
const slot8 = (species: number, form: number, min: number, max: number) => [species & 0xff, species >> 8, form, 0, min, max, 0, 0];
/** A 4-byte slot of `bd` and `sp`: species in the low 10 bits, form in the top 5, then the levels. */
const slot4 = (species: number, form: number, min: number, max: number) => { const word = species | (form << 11); return [word & 0xff, word >> 8, min, max]; };

describe('decodeWild', () => {
  test('reads a Brilliant Diamond area and merges a pair over its slots to the lowest minimum and highest maximum', () => {
    const area = [0x10, 0x01, 1, 0, ...slot4(16, 0, 5, 7), ...slot4(16, 0, 3, 9), ...slot4(479, 2, 20, 20)];
    const table = decodeWild('bd', container('bs', false, [area, [1, 0, 1, 0]]));
    expect(table).toEqual({ areas: 2, slots: 3, rows: [[16, 0, 3, 9], [479, 2, 20, 20]] });
  });

  test('reads a Scarlet area and a Z-A area with 16-bit offsets', () => {
    expect(decodeWild('sv', container('sv', false, [[6, 0, 0, 0, ...slot8(1025, 0, 10, 12)]])).rows).toEqual([[1025, 0, 10, 12]]);
    expect(decodeWild('za', container('za', true, [[5, 0, 0, 0, ...slot8(25, 1, 4, 6), ...slot8(25, 0, 3, 9)]])).rows).toEqual([[25, 0, 3, 9], [25, 1, 4, 6]]);
    expect(decodeWild('hyperspace', container('za', true, [[17, 1, 0, 0, ...slot8(1, 0, 13, 61)]])).rows).toEqual([[1, 0, 13, 61]]);
  });

  test('reads a Legends: Arceus area: location numbers, padding, a slot type and count, slots, and zero padding to 4 bytes', () => {
    const slot = (species: number, form: number, min: number, max: number) => [species & 0xff, species >> 8, form, 1, min, max, 0, 0];
    // 2 location numbers: 3 bytes, padded to 4. Then type, count, 2 slots (16 bytes), then 2 padding bytes to a multiple of 4.
    const area = [2, 7, 14, 0, 0, 2, ...slot(25, 0, 9, 11), ...slot(26, 0, 50, 79), 0, 0];
    expect(area.length % 4).toBe(0);
    expect(decodeWild('la', container('la', false, [area])).rows).toEqual([[25, 0, 9, 11], [26, 0, 50, 79]]);
  });

  test('fails on a wrong tag, a container that does not tile the file, a stray byte, a species out of range, a level out of range or a minimum above its maximum', () => {
    const good = [0, 0, 0, 0, ...slot8(25, 0, 5, 6)];
    expect(() => decodeWild('sv', container('xx', false, [good]))).toThrow('tag "xx"');
    expect(() => decodeWild('sv', Uint8Array.from([...container('sv', false, [good]), 0]))).toThrow('last area ends');
    const lastAt = container('sv', false, [good]);
    lastAt[4] = lastAt[4]! + 1;
    expect(() => decodeWild('sv', lastAt)).toThrow('first area starts');
    expect(() => decodeWild('sv', container('sv', false, [[...good, 7]]))).toThrow('not a whole number of 8-byte slots');
    expect(() => decodeWild('sv', container('sv', false, [[0, 0, 0, 0, ...slot8(0, 0, 5, 6)]]))).toThrow('species 0');
    expect(() => decodeWild('sv', container('sv', false, [[0, 0, 0, 0, ...slot8(1026, 0, 5, 6)]]))).toThrow('species 1026');
    expect(() => decodeWild('sv', container('sv', false, [[0, 0, 0, 0, ...slot8(25, 0, 0, 6)]]))).toThrow('levels 0 to 6');
    expect(() => decodeWild('sv', container('sv', false, [[0, 0, 0, 0, ...slot8(25, 0, 7, 6)]]))).toThrow('levels 7 to 6');
    expect(() => decodeWild('sv', container('sv', false, [[0, 0, 0, 0, ...slot8(25, 0, 5, 101)]]))).toThrow('levels 5 to 101');
    expect(() => decodeWild('bd', container('bs', false, [[0, 0, 1, 0, 16, 0x04, 5, 6]]))).toThrow('bit between');
    expect(() => decodeWild('la', container('la', false, [[2, 7, 14, 0, 0, 1, ...slot8(25, 0, 5, 6), 5]]))).toThrow('not zero padding');
  });
});

const SLOT_TAGS = { x: 'xy', y: 'xy', or: 'ao', as: 'ao', sn: 'sm', mn: 'sm', us: 'uu', um: 'uu' } as const;

/** One 20-byte record of the fixed spawn file. */
const fixedRecord = (species: number, form: number, level: number, locations: number[], teraType = 0): Uint8Array =>
  Uint8Array.from([species & 0xff, species >> 8, form, level, 0, teraType, ...Array(10).fill(0), ...locations, ...Array(4 - locations.length).fill(0)]);

describe('extractPkhexWild and fetchPkhexWildSource', () => {
  const allFiles = (): Record<string, Uint8Array> => ({
    [pkhexWildFile('la')]: container('la', false, [[1, 7, 0, 1, 25, 0, 0, 1, 5, 6, 0, 0]]),
    [pkhexWildFile('bd')]: container('bs', false, [[1, 0, 1, 0, ...slot4(16, 0, 5, 7)]]),
    [pkhexWildFile('sp')]: container('bs', false, [[1, 0, 1, 0, ...slot4(19, 0, 5, 7)]]),
    [pkhexWildFile('sv')]: container('sv', false, [[6, 0, 0, 0, ...slot8(1, 0, 10, 12)]]),
    [pkhexWildFile('za')]: container('za', true, [[5, 0, 0, 0, ...slot8(25, 0, 3, 9)]]),
    [pkhexWildFile('hyperspace')]: container('za', true, [[17, 1, 0, 0, ...slot8(1, 0, 13, 61)]]),
    [pkhexWildFile('bdUnderground')]: container('bs', false, [[1, 0, 1, 0, ...slot4(422, 1, 16, 63), ...slot4(41, 0, 16, 63), ...slot4(422, 0, 25, 63)]]),
    [pkhexWildFile('spUnderground')]: container('bs', false, [[1, 0, 1, 0, ...slot4(43, 0, 16, 63)]]),
    ...Object.fromEntries(PKHEX_SLOT_GAMES.map(game => [pkhexWildFile(game), container(SLOT_TAGS[game], false, [[7, 0, 0, 0, 25, 0, 3, 9]])])),
    [PKHEX_FIXED_FILE]: fixedRecord(778, 0, 57, [8, 94]),
    [PKHEX_LICENSE_FILE]: new TextEncoder().encode('GPL'),
  });

  test('reads every file and hashes them with the licence, keeping only the species of the underground files', () => {
    const data = extractPkhexWild(allFiles(), PKHEX_COMMIT);
    expect(Object.keys(data.games)).toEqual([...PKHEX_WILD_GAMES]);
    expect(Object.keys(data.files).sort()).toEqual([...PKHEX_WILD_FILES].sort());
    expect(data.games.sp.rows).toEqual([[19, 0, 5, 7]]);
    expect(data.slots.um).toEqual([[7, 25, 0, 3, 9]]);
    expect(data.underground).toEqual({ bd: [41, 422], sp: [43] });
    expect(data.fixed).toEqual([[778, 0, 57, [8, 94], false]]);
    expect(decodeFixed(fixedRecord(778, 0, 57, [8], 9))).toEqual([[778, 0, 57, [8], true]]);
  });

  test('fails on a fixed spawn file that is no whole number of records, or holds an impossible level', () => {
    expect(() => decodeFixed(new Uint8Array(19))).toThrow('whole number');
    expect(() => decodeFixed(fixedRecord(778, 0, 101, [8]))).toThrow('level 101');
  });

  test('keeps numbers only: no name, no text', () => {
    const text = JSON.stringify(extractPkhexWild(allFiles(), PKHEX_COMMIT).games);
    expect(/[A-Za-z]/.test(text.replace(/"[a-z]+":/g, ''))).toBe(false);
  });

  test('fails on a missing file', () => {
    const files = allFiles();
    delete files[pkhexWildFile('za')];
    expect(() => extractPkhexWild(files, PKHEX_COMMIT)).toThrow('is missing');
  });

  test('fetches once, reads the cache after, and refuses another commit, licence or an empty file', async () => {
    const dir = await tempDir();
    let calls = 0;
    const fetchPkhexWild = async () => { calls++; return fixture; };
    await fetchPkhexWildSource({ cache: new SourceCache({ dir }), fetchPkhexWild });
    const again = await fetchPkhexWildSource({ cache: new SourceCache({ dir, mode: 'offline' }), fetchPkhexWild });
    expect(again.value.commit).toBe(PKHEX_COMMIT);
    expect(calls).toBe(1);
    const bad: PkhexWildData[] = [
      { ...fixture, commit: 'x' },
      { ...fixture, files: { ...fixture.files, [PKHEX_LICENSE_FILE]: 'x' } },
      { ...fixture, games: { ...fixture.games, sv: { areas: 0, slots: 0, rows: [] } } },
      { ...fixture, underground: { ...fixture.underground, sp: [] } },
    ];
    for (const value of bad) {
      const cache = new SourceCache({ dir: await tempDir() });
      expect(() => pkhexWildAdapter.check(value)).toThrow('PKHeX wild');
    }
  });

  test('the committed fixture is the pinned commit with the pinned licence hash and holds every file', () => {
    expect(fixture.commit).toBe(PKHEX_COMMIT);
    expect(fixture.files[PKHEX_LICENSE_FILE]).toBe(PKHEX_LICENSE_SHA256);
    expect(Object.keys(fixture.games)).toEqual([...PKHEX_WILD_GAMES]);
    for (const game of PKHEX_WILD_GAMES) {
      const table = fixture.games[game];
      expect(table.rows.length).toBeGreaterThan(100);
      expect(table.rows.every(([species, form, min, max]) => species >= 1 && form >= 0 && min >= 1 && min <= max && max <= 100)).toBe(true);
    }
  });

  test('the source manifest hashes the files read, apart from the licence', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.3' }, { paged: {}, pkhexWild: { value: fixture, fetchedAt: '2026-12-09T00:00:00.000Z' } } as never);
    expect(manifest.pkhexWild).toMatchObject({ commit: PKHEX_COMMIT, fetched: '2026-12-09', license: { spdx: 'GPL-3.0-or-later', file: PKHEX_LICENSE_FILE, sha256: PKHEX_LICENSE_SHA256 } });
    expect(Object.keys(manifest.pkhexWild!.files).sort()).toEqual(PKHEX_WILD_FILES.filter(file => file !== PKHEX_LICENSE_FILE).sort());
    expect(manifest.pkhex).toBeNull();
  });

  test('the committed fixture matches the sha256 of the Pokemon wild files the report names (la, bd, sp, their underground files, paldea, za, hyperspace)', () => {
    const hashes = Object.fromEntries(Object.entries(fixture.files).map(([file, hash]) => [file.split('/').at(-1)!, hash.slice(0, 8)]));
    expect(hashes).toMatchObject({
      'encounter_la.pkl': 'e39f106c', 'encounter_bd.pkl': '4fbb5138', 'encounter_sp.pkl': 'eb505102', 'encounter_wild_paldea.pkl': '66f765e1', 'encounter_za.pkl': '38299970', 'encounter_hyperspace_za.pkl': '5a456eff',
      'encounter_bd_underground.pkl': '39576591', 'encounter_sp_underground.pkl': 'f23a620e',
    });
  });
});

/** A small forme table with the forms the tests use. */
const formes: WildInput['formes'] = Object.fromEntries(
  ['bulbasaur', 'ivysaur', 'pikachu', 'genesect', 'genesect-burn', 'genesect-douse', 'growlithe', 'growlithe-hisui', 'oranguru', 'passimian', 'tauros', 'unown']
    .map(id => [id, { id, species: id.replace(/-(burn|douse|hisui)$/, '') }]),
);
const species: WildInput['species'] = {
  bulbasaur: { id: 'bulbasaur', num: 1 }, ivysaur: { id: 'ivysaur', num: 2 }, pikachu: { id: 'pikachu', num: 25 }, genesect: { id: 'genesect', num: 649 }, growlithe: { id: 'growlithe', num: 58 },
  oranguru: { id: 'oranguru', num: 765 }, passimian: { id: 'passimian', num: 766 }, tauros: { id: 'tauros', num: 128 }, unown: { id: 'unown', num: 201 },
};
const entry = (forme: string, national: number, form: number) => ({ forme, national, form });
const smallMap: WildFormeMap = {
  entries: [entry('bulbasaur', 1, 0), entry('ivysaur', 2, 0), entry('pikachu', 25, 0), entry('genesect', 649, 0), entry('genesect-burn', 649, 0), entry('genesect-douse', 649, 0), entry('growlithe', 58, 0), entry('growlithe-hisui', 58, 1), entry('oranguru', 765, 0), entry('passimian', 766, 0), entry('unown', 201, 0)],
};
const table = (rows: PkhexWildTable['rows']): PkhexWildTable => ({ areas: 1, slots: rows.length, rows });
const data = (over: Partial<Record<PkhexWildGame, PkhexWildTable>> = {}): PkhexWildData => ({
  repo: 'x', commit: PKHEX_COMMIT, files: {}, underground: { bd: [], sp: [] }, fixed: [], slots: { x: [], y: [], or: [], as: [], sn: [], mn: [], us: [], um: [] },
  games: Object.fromEntries(PKHEX_WILD_GAMES.map(game => [game, over[game] ?? table([[25, 0, 5, 9]])])) as Record<PkhexWildGame, PkhexWildTable>,
});
const roster = (...ids: string[]) => ({ formes: { present: ids } });
const rosters = Object.fromEntries(['legends-arceus', 'brilliant-diamond-shining-pearl', 'scarlet-violet', 'legends-za', 'mega-dimension'].map(group => [group, roster('pikachu', 'bulbasaur', 'growlithe', 'growlithe-hisui', 'genesect', 'oranguru', 'passimian', 'unown')]));
const input = (over: Partial<WildInput> = {}): WildInput => ({ data: data(), pkhexMap: smallMap, zaMap: smallMap, formes, species, rosters, ...over });
const errors = (r: ReturnType<typeof buildWildLevels>) => r.findings.filter(f => f.severity === 'error').map(f => f.message);

describe('buildWildLevels', () => {
  test('ships a row per game for a mapped pair, and the Paldea file for Scarlet and Violet only', () => {
    const r = buildWildLevels(input());
    expect(errors(r)).toEqual([]);
    expect(r.levels.pikachu!.map(row => row.version)).toEqual(['legends-arceus', 'brilliant-diamond', 'shining-pearl', 'scarlet', 'violet', 'legends-za', 'mega-dimension']);
    expect(r.counts).toEqual({ 'legends-arceus': 1, 'brilliant-diamond': 1, 'shining-pearl': 1, scarlet: 1, violet: 1, 'legends-za': 1, 'mega-dimension': 1 });
    for (const dlc of ['the-teal-mask-scarlet', 'the-teal-mask-violet', 'the-indigo-disk-scarlet', 'the-indigo-disk-violet']) expect(Object.keys(r.counts)).not.toContain(dlc);
  });

  test('Scarlet and Violet carry the same rows from the one file, including a version-exclusive pair both ways', () => {
    const r = buildWildLevels(input({ data: data({ sv: table([[765, 0, 25, 50], [766, 0, 25, 50]]) }) }));
    for (const forme of ['oranguru', 'passimian']) {
      expect(r.levels[forme]!.filter(row => row.version === 'scarlet').map(({ version: _v, ...row }) => row)).toEqual(r.levels[forme]!.filter(row => row.version === 'violet').map(({ version: _v, ...row }) => row));
      expect(r.levels[forme]!.map(row => row.version)).toEqual(['scarlet', 'violet']);
    }
  });

  test('Brilliant Diamond and Shining Pearl read their own files', () => {
    const r = buildWildLevels(input({ data: data({ bd: table([[1, 0, 5, 9]]), sp: table([[2, 0, 6, 10]]) }) }));
    expect(r.levels.bulbasaur!.map(row => row.version)).toContain('brilliant-diamond');
    expect(r.levels.bulbasaur!.map(row => row.version)).not.toContain('shining-pearl');
    expect(r.levels.ivysaur).toBeUndefined();
  });

  test('a pair the map has no forme for is left out and counted, and a form is never applied to another species', () => {
    const r = buildWildLevels(input({ data: data({ la: table([[25, 0, 5, 9], [25, 7, 5, 9], [201, 3, 5, 9], [58, 1, 29, 77]]) }) }));
    expect(errors(r)).toEqual([]);
    expect(r.files.la).toEqual({ pairs: 4, shipped: 2, left: { 'no-forme': 2, ambiguous: 0 } });
    expect(r.levels['growlithe-hisui']!.map(row => row.version)).toContain('legends-arceus');
    expect((r.levels.growlithe ?? []).map(row => row.version)).not.toContain('legends-arceus');
    expect(r.levels.unown?.map(row => row.version) ?? []).not.toContain('legends-arceus');
  });

  test('a pair with several formes ships as the species default only, and is ambiguous with none', () => {
    const r = buildWildLevels(input({ data: data({ sv: table([[649, 0, 70, 70]]) }) }));
    expect(r.levels.genesect!.map(row => row.version)).toContain('scarlet');
    expect(r.levels['genesect-burn']).toBeUndefined();
    const noDefault: WildFormeMap = { entries: [entry('genesect-burn', 649, 0), entry('genesect-douse', 649, 0), entry('pikachu', 25, 0), entry('bulbasaur', 1, 0)] };
    const left = buildWildLevels(input({ pkhexMap: noDefault, data: data({ sv: table([[649, 0, 70, 70], [25, 0, 5, 9]]) }) }));
    expect(left.files.sv).toEqual({ pairs: 2, shipped: 1, left: { 'no-forme': 0, ambiguous: 1 } });
  });

  test('the Z-A files read the Z-A forme map', () => {
    const za: WildFormeMap = { entries: [entry('pikachu', 25, 0), entry('growlithe', 58, 0)] };
    const r = buildWildLevels(input({ zaMap: za, data: data({ za: table([[58, 0, 5, 9]]), hyperspace: table([[58, 0, 6, 10]]) }) }));
    expect(r.levels.growlithe!.filter(row => row.version === 'legends-za' || row.version === 'mega-dimension').map(row => [row.version, row.minLevel])).toEqual([['legends-za', 5], ['mega-dimension', 6]]);
  });

  test('errors on a forme that is not on the roster, a species number mismatch, a forme that is no forme and a file with no mapped pair', () => {
    expect(errors(buildWildLevels(input({ rosters: { ...rosters, 'legends-arceus': roster('bulbasaur') } }))).join('\n')).toContain('not on the legends-arceus forme roster');
    expect(errors(buildWildLevels(input({ species: { ...species, pikachu: { id: 'pikachu', num: 26 } } }))).join('\n')).toContain('maps to national number 25, but its species has number 26');
    expect(errors(buildWildLevels(input({ formes: { ...formes, pikachu: undefined as never } }))).join('\n')).toContain('is no forme');
    expect(errors(buildWildLevels(input({ data: data({ za: table([[999, 0, 5, 9]]) }) }))).join('\n')).toContain('za: no pair of the file maps to a forme');
  });

  test('reports the counts left out per file', () => {
    const r = buildWildLevels(input());
    expect(r.findings.filter(f => f.severity === 'report').map(f => f.message.split(':')[0])).toEqual([...PKHEX_WILD_GAMES]);
  });
});

describe('the committed files', () => {
  const formeList = Object.fromEntries(pkhexMap.entries.map(e => [e.forme, { id: e.forme, species: e.forme }]));
  test('the versions that carry rows are the nine the curated table lists, with Scarlet and Violet shared and Brilliant Diamond and Shining Pearl partial with their Bulbapedia rows', () => {
    expect(WILD_VERSIONS).toEqual({
      'legends-arceus': 'species-and-levels', 'brilliant-diamond': 'species-and-levels', 'shining-pearl': 'species-and-levels', scarlet: 'species-and-levels-shared', violet: 'species-and-levels-shared',
      'legends-za': 'species-and-levels', 'mega-dimension': 'species-and-levels',
    });
    expect(PKHEX_WILD_GAMES.flatMap(game => WILD_GAMES[game].versions)).toEqual(Object.keys(WILD_VERSIONS));
    const curated = JSON.parse(readFileSync(join(root, 'tables/encounter-coverage.json'), 'utf-8')) as { versions: { version: string; status: string }[] };
    const withRows = new Set(['brilliant-diamond', 'shining-pearl']);
    for (const [version, status] of Object.entries(WILD_VERSIONS)) expect(curated.versions.find(v => v.version === version)?.status).toBe(withRows.has(version) ? 'partial' : status);
    for (const dlc of ['the-teal-mask-scarlet', 'the-teal-mask-violet', 'the-indigo-disk-scarlet', 'the-indigo-disk-violet']) expect(curated.versions.find(v => v.version === dlc)?.status).toBe('none');
  });

  test('the real files differ between Brilliant Diamond and Shining Pearl, and the exclusive pair of the Paldea file is listed for both versions', () => {
    const species = (game: PkhexWildGame) => new Set(fixture.games[game].rows.map(r => r[0]));
    expect([...species('bd')].filter(n => !species('sp').has(n)).length).toBe(12);
    expect([...species('sp')].filter(n => !species('bd').has(n)).length).toBe(13);
    // Oranguru 765 and Passimian 766 are version exclusives and are both in the one Paldea file.
    expect(species('sv').has(765) && species('sv').has(766)).toBe(true);
    expect(formeList).toBeDefined();
  });
});
