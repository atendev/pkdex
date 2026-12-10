import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { abilitySlots, checkZaTextport, FormeMapSchema, ZaTextport } from '../../scripts/history/zaTextport';
import {
  extractZaTextport, fetchZaTextportSource, ZA_TEXTPORT_COMMIT, ZA_TEXTPORT_FILES, ZA_TEXTPORT_LICENSE_SHA256, type ZaTextportData,
} from '../../scripts/history/zaTextportSource';
import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { SourceCache } from '../../scripts/pipeline/cache';
import { cleanupTempDirs, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const root = join(import.meta.dirname, '../..');
const fixture = JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/zatextport.json.gz'))).toString('utf-8')) as ZaTextportData;
const map = FormeMapSchema.parse(JSON.parse(readFileSync(join(root, 'tables/za-textport-formes.json'), 'utf-8')));

const stats = (HP: number, ATK: number, DEF: number, SPA: number, SPD: number, SPE: number) => ({ HP, ATK, DEF, SPA, SPD, SPE });
const personalRow = (over: Record<string, unknown> = {}) => ({
  IsPresentInGame: true,
  Info: { SpeciesNational: 308, Form: 0, DebutVersion: 1 },
  Type1: 1, Type2: 13, Ability1: 74, Ability2: 74, AbilityH: 140,
  EggGroup1: 8, EggGroup2: 8,
  EVYield: stats(0, 0, 0, 0, 0, 2), Base: stats(60, 60, 75, 60, 75, 80),
  ...over,
});
const paramRow = (over: Record<string, unknown> = {}) => ({
  Table: [{ WazaID: 1, ExtentionType: 0, Type: 0, Power: 40, CriticalRank: 0, HpRecoverRatio: 0, DamageDrainRatio: 0, DamageRecoverRatio: 0, ...over }],
});
const files = (over: Record<string, unknown> = {}): Record<string, string> => ({
  'Raw/personal_array.json': JSON.stringify({ Table: [personalRow()] }),
  'Raw/personal_waza_param_array.json': JSON.stringify({ Table: [paramRow()] }),
  'Raw/waza_array.json': JSON.stringify({ Table: [{ MoveID: 1, CanUseMove: true }, { MoveID: 2, CanUseMove: false }] }),
  LICENSE: 'MIT',
  ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])),
});

describe('extractZaTextport', () => {
  test('reads the personal rows and the usable moves into numbers', () => {
    const data = extractZaTextport(files(), 'abc');
    expect(data.commit).toBe('abc');
    expect(data.personal).toEqual([{
      national: 308, form: 0, debut: 1, types: [1, 13], abilities: [74, 74, 140], eggGroups: [8, 8],
      evYield: [0, 0, 0, 0, 0, 2], baseStats: [60, 60, 75, 60, 75, 80],
    }]);
    expect(data.moves).toEqual([{ id: 1, type: 0, power: 40, critRank: 0, heal: 0, drain: 0, recoil: 0 }]);
    expect(Object.keys(data.files).sort()).toEqual([...ZA_TEXTPORT_FILES, 'LICENSE'].sort());
  });

  test('leaves out rows not present in the game and moves that cannot be used', () => {
    const data = extractZaTextport(files({
      'Raw/personal_array.json': { Table: [personalRow({ IsPresentInGame: false }), personalRow({ Info: { SpeciesNational: 1, Form: 0, DebutVersion: 1 } })] },
      'Raw/personal_waza_param_array.json': { Table: [paramRow(), paramRow({ WazaID: 2 }), paramRow({ WazaID: 1, ExtentionType: 3 })] },
    }), 'abc');
    expect(data.personal.map(r => r.national)).toEqual([1]);
    expect(data.moves.map(m => m.id)).toEqual([1]);
  });

  test('reads a recoil of the dump as a positive percent', () => {
    const data = extractZaTextport(files({ 'Raw/personal_waza_param_array.json': { Table: [paramRow({ DamageRecoverRatio: -33 })] } }), 'abc');
    expect(data.moves[0]!.recoil).toBe(33);
  });

  test('fails on a missing file, a value out of range, a duplicate or a usable move with no row', () => {
    const { LICENSE: _, ...noLicense } = files();
    expect(() => extractZaTextport(noLicense, 'abc')).toThrow('LICENSE: is missing');
    expect(() => extractZaTextport(files({ 'Raw/personal_array.json': { Table: [personalRow({ Type1: 18 })] } }), 'abc')).toThrow('Type1');
    expect(() => extractZaTextport(files({ 'Raw/personal_array.json': { Table: [personalRow(), personalRow()] } }), 'abc')).toThrow('twice');
    expect(() => extractZaTextport(files({ 'Raw/personal_waza_param_array.json': { Table: [paramRow(), paramRow()] } }), 'abc')).toThrow('two base rows');
    expect(() => extractZaTextport(files({ 'Raw/waza_array.json': { Table: [{ MoveID: 9, CanUseMove: true }] } }), 'abc')).toThrow('no base row');
    expect(() => extractZaTextport(files({ 'Raw/personal_array.json': { nope: [] } }), 'abc')).toThrow('no Table array');
  });

  test('keeps no text of the dump: every field of the extract is a number', () => {
    const data = extractZaTextport(files(), 'abc');
    const values = [...data.personal, ...data.moves].flatMap(row => Object.values(row).flat());
    expect(values.every(v => typeof v === 'number')).toBe(true);
  });
});

describe('fetchZaTextportSource', () => {
  test('fetches once, reads the cache after, and refuses another commit or licence', async () => {
    const dir = await tempDir();
    let calls = 0;
    const good: ZaTextportData = { ...fixture };
    const fetchZaTextport = async () => { calls++; return good; };
    await fetchZaTextportSource({ cache: new SourceCache({ dir }), fetchZaTextport });
    const again = await fetchZaTextportSource({ cache: new SourceCache({ dir, mode: 'offline' }), fetchZaTextport });
    expect(again.value.commit).toBe(ZA_TEXTPORT_COMMIT);
    expect(calls).toBe(1);

    const bad = [
      { ...good, commit: 'x' },
      { ...good, files: { ...good.files, LICENSE: 'x' } },
      { ...good, personal: [] },
    ];
    for (const value of bad) {
      const cache = new SourceCache({ dir: await tempDir() });
      expect(fetchZaTextportSource({ cache, fetchZaTextport: async () => value })).rejects.toThrow('za-textport');
    }
  });

  test('the committed fixture is the pinned commit with the pinned licence hash', () => {
    expect(fixture.commit).toBe(ZA_TEXTPORT_COMMIT);
    expect(fixture.files.LICENSE).toBe(ZA_TEXTPORT_LICENSE_SHA256);
  });

  test('the source manifest hashes the files read', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.2' }, { paged: {}, zaTextport: { value: fixture, fetchedAt: '2026-12-09T00:00:00.000Z' } } as never);
    expect(manifest.zaTextport).toMatchObject({ commit: ZA_TEXTPORT_COMMIT, fetched: '2026-12-09', license: { spdx: 'MIT', sha256: ZA_TEXTPORT_LICENSE_SHA256 } });
    expect(Object.keys(manifest.zaTextport!.files).sort()).toEqual([...ZA_TEXTPORT_FILES].sort());
  });
});

describe('ZaTextport', () => {
  const data: ZaTextportData = {
    repo: 'r', commit: 'c', files: {},
    personal: [
      { national: 308, form: 0, debut: 1, types: [1, 13], abilities: [74, 74, 140], eggGroups: [8, 8], evYield: [0, 0, 0, 0, 0, 2], baseStats: [60, 60, 75, 60, 75, 80] },
      { national: 308, form: 1, debut: 52, types: [0, 0], abilities: [74, 74, 140], eggGroups: [8, 15], evYield: [0, 0, 0, 0, 0, 0], baseStats: [60, 100, 85, 80, 85, 100] },
    ],
    moves: [
      { id: 10, type: 11, power: 1, critRank: 1, heal: 50, drain: 0, recoil: 33 },
      { id: 11, type: 0, power: 90, critRank: 6, heal: 0, drain: 75, recoil: 0 },
    ],
  };
  const zat = new ZaTextport(data, { entries: [{ forme: 'medicham', national: 308, form: 0 }, { forme: 'medicham-mega', national: 308, form: 1 }, { forme: 'ghost', national: 999, form: 0 }], unmapped: [] });

  test('reads a forme by its mapped number and form', () => {
    expect(zat.forme('medicham')).toEqual({
      national: 308, form: 0, newMega: false, types: ['fighting', 'psychic'], baseStats: { hp: 60, atk: 60, def: 75, spa: 60, spd: 75, spe: 80 },
      abilityNumbers: [74, 74, 140], eggGroups: ['human-like'], evYield: { spe: 2 },
    });
    expect(zat.forme('medicham-mega')).toMatchObject({ newMega: true, types: ['normal'], eggGroups: ['human-like', 'undiscovered'], evYield: {} });
  });

  test('has no row for an unmapped forme or a map entry that points at nothing', () => {
    expect(zat.forme('nope')).toBeUndefined();
    expect(zat.forme('ghost')).toBeUndefined();
  });

  test('reads a move: no power for a placeholder, fractions in lowest terms, no crit ratio for a rank above 2', () => {
    expect(zat.move(10)).toEqual({ type: 'grass', power: null, critRatio: 2, heal: [1, 2], recoil: [33, 100] });
    expect(zat.move(11)).toEqual({ type: 'normal', power: 90, drain: [3, 4] });
    expect(zat.move(12)).toBeUndefined();
    expect(zat.hasMove(10)).toBe(true);
    expect(zat.hasMove(12)).toBe(false);
  });

  test('knows whether the dump has hidden slots and effort yields', () => {
    expect(zat.hasHiddenSlot()).toBe(true);
    expect(zat.hasEffortYield()).toBe(true);
    const bare = new ZaTextport({ ...data, personal: [{ ...data.personal[0]!, abilities: [1, 1, 1], evYield: [0, 0, 0, 0, 0, 0] }] }, { entries: [], unmapped: [] });
    expect(bare.hasHiddenSlot()).toBe(false);
    expect(bare.hasEffortYield()).toBe(false);
  });

  test('reads ability slots, dropping a repeated slot and an unknown number, and none for a Z-A Mega', () => {
    const ids: Record<number, string> = { 74: 'pure-power', 140: 'telepathy' };
    const idOf = (n: number) => ids[n];
    expect(abilitySlots(zat.forme('medicham')!, idOf)).toEqual({ '0': 'pure-power', '1': undefined, H: 'telepathy' });
    expect(abilitySlots(zat.forme('medicham')!, n => (n === 140 ? undefined : ids[n]))).toEqual({ '0': 'pure-power', '1': undefined, H: undefined });
    expect(abilitySlots(zat.forme('medicham-mega')!, idOf)).toBeUndefined();
  });
});

describe('tables/za-textport-formes.json', () => {
  const zat = new ZaTextport(fixture, map);

  test('maps every entry to a row of the dump, once', () => {
    const forms = map.entries.map(e => e.forme);
    expect(new Set(forms).size).toBe(forms.length);
    for (const forme of forms) expect(zat.forme(forme)).toBeDefined();
  });

  test('holds the facts the integration rests on', () => {
    expect(zat.forme('medicham')).toMatchObject({ types: ['fighting', 'psychic'], newMega: false });
    expect(zat.forme('medicham-mega')?.newMega).toBe(false);
    expect(zat.move(74)).toMatchObject({ type: 'grass', power: null });
  });

  test('checkZaTextport finds a mapped forme that is no forme, and a roster forme with no map entry', () => {
    const findings = checkZaTextport({
      zat, formes: {}, species: {}, roster: ['extra'], moves: {}, moveRoster: [], abilityNumbers: new Set(),
    });
    expect(findings.some(f => f.message.includes('is mapped but is no forme'))).toBe(true);
    expect(findings.some(f => f.message.includes('extra is on the Legends: Z-A roster'))).toBe(true);
    expect(findings.every(f => f.severity === 'error' && f.check === 'za-textport:forme-map')).toBe(true);
  });
});
