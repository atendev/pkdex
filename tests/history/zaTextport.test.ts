import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { abilitySlots, checkItemMap, checkZaBaseExperience, checkZaTextport, FormeMapSchema, ItemMapSchema, ZaTextport } from '../../scripts/history/zaTextport';
import {
  extractZaTextport, fetchZaTextportSource, zaTextportAdapter, ZA_TEXTPORT_COMMIT, ZA_TEXTPORT_FILES, ZA_TEXTPORT_LICENSE_SHA256, type ZaTextportData,
} from '../../scripts/history/zaTextportSource';
import { AbilityMapSchema, FormeMapSchema as PkhexFormeMapSchema, Pkhex } from '../../scripts/history/pkhex';
import type { PkhexData } from '../../scripts/history/pkhexSource';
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
  EggGroup1: 8, EggGroup2: 8, EvoStage: 2, BaseEXPAddend: 0,
  EVYield: stats(0, 0, 0, 0, 0, 2), Base: stats(60, 60, 75, 60, 75, 80), CatchRate: 180, BaseFriendship: 50,
  ...over,
});
const paramRow = (over: Record<string, unknown> = {}) => ({
  Table: [{ WazaID: 1, ExtentionType: 0, Type: 0, Power: 40, CriticalRank: 0, HpRecoverRatio: 0, DamageDrainRatio: 0, DamageRecoverRatio: 0, ...over }],
});
const itemRow = (over: Record<string, unknown> = {}) => ({ Id: 2, Price: 600, PriceMegaShard: 0, PriceColorfulScrew: 0, MachineIndex: -1, InternalName: 'HAIPAABOORU', ...over });
const shotRow = (over: Record<string, unknown> = {}) => ({ WazaId: 1, ChargeFrame: 10, AttackLoopFrame: 20, WazaRecastTime: 6, EffectTime: 7.5, WazaRangeMin: 0.5, WazaRangeMax: 2, EffectiveRange: 99, ...over });
const shotRows = (...rows: unknown[]) => ({ Table: rows });
const files = (over: Record<string, unknown> = {}): Record<string, string> => ({
  'Raw/personal_array.json': JSON.stringify({ Table: [personalRow()] }),
  'Raw/personal_waza_param_array.json': JSON.stringify({ Table: [paramRow()] }),
  'Raw/waza_array.json': JSON.stringify({ Table: [{ MoveID: 1, CanUseMove: true }, { MoveID: 2, CanUseMove: false }] }),
  'Raw/item_data.json': JSON.stringify({ Table: [itemRow()] }),
  'Raw/waza_param_array.json': JSON.stringify({ Table: [shotRows(shotRow())] }),
  LICENSE: 'MIT',
  ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])),
});

describe('extractZaTextport', () => {
  test('reads the personal rows and the usable moves into numbers', () => {
    const data = extractZaTextport(files(), 'abc');
    expect(data.commit).toBe('abc');
    expect(data.personal).toEqual([{
      national: 308, form: 0, debut: 1, types: [1, 13], abilities: [74, 74, 140], eggGroups: [8, 8],
      evYield: [0, 0, 0, 0, 0, 2], baseStats: [60, 60, 75, 60, 75, 80], catchRate: 180, baseFriendship: 50, evoStage: 2, baseExpAddend: 0,
    }]);
    expect(data.moves).toEqual([{ id: 1, type: 0, power: 40, critRank: 0, heal: 0, drain: 0, recoil: 0 }]);
    expect(Object.keys(data.files).sort()).toEqual([...ZA_TEXTPORT_FILES, 'LICENSE'].sort());
    expect(data.items).toEqual([{ id: 2, price: 600, megaShard: 0, colorfulScrew: 0, machine: -1 }]);
  });

  test('reads items by number and drops their names, and fails on a repeated number or a price out of range', () => {
    const data = extractZaTextport(files({ 'Raw/item_data.json': { Table: [itemRow({ Id: 9, Price: 0, PriceMegaShard: 540 }), itemRow({ Id: 328, Price: 0, MachineIndex: 0 })] } }), 'abc');
    expect(data.items).toEqual([{ id: 9, price: 0, megaShard: 540, colorfulScrew: 0, machine: -1 }, { id: 328, price: 0, megaShard: 0, colorfulScrew: 0, machine: 0 }]);
    expect(() => extractZaTextport(files({ 'Raw/item_data.json': { Table: [itemRow(), itemRow()] } }), 'abc')).toThrow('twice');
    expect(() => extractZaTextport(files({ 'Raw/item_data.json': { Table: [itemRow({ Price: -5 })] } }), 'abc')).toThrow('Price');
  });

  test('leaves out rows not present in the game and moves that cannot be used', () => {
    const data = extractZaTextport(files({
      'Raw/personal_array.json': { Table: [personalRow({ IsPresentInGame: false }), personalRow({ Info: { SpeciesNational: 1, Form: 0, DebutVersion: 1 } })] },
      'Raw/personal_waza_param_array.json': { Table: [paramRow(), paramRow({ WazaID: 2 }), paramRow({ WazaID: 1, ExtentionType: 3 })] },
    }), 'abc');
    expect(data.personal.map(r => r.national)).toEqual([1]);
    expect(data.moves.map(m => m.id)).toEqual([1]);
  });

  test('reads the power of the Plus Move and Rogue variant rows, once for a repeated row, and fails on a repeat that differs', () => {
    const variants = (rows: unknown[]) => extractZaTextport(files({ 'Raw/personal_waza_param_array.json': { Table: [paramRow(), ...rows] } }), 'abc').moves[0]!;
    const move = variants([paramRow({ ExtentionType: 1, Power: 48 }), paramRow({ ExtentionType: 2, Power: 20 }), paramRow({ ExtentionType: 2, Power: 20 }), paramRow({ ExtentionType: 1, WazaID: 99, Power: 5 })]);
    expect([move.plusPower, move.roguePower]).toEqual([48, 20]);
    expect(variants([]).plusPower).toBeUndefined();
    expect(() => variants([paramRow({ ExtentionType: 2, Power: 20 }), paramRow({ ExtentionType: 2, Power: 25 })])).toThrow('different powers');
  });

  test('reads a variant power of 0 or 1 as the placeholder and lists the move numbers', () => {
    const row = (id: number, over: object = {}) => ({ id, type: 0, power: 40, critRank: 0, heal: 0, drain: 0, recoil: 0, ...over });
    const zat = new ZaTextport({ ...fixture, moves: [row(7, { plusPower: 1, roguePower: 0 }), row(3, { plusPower: 2, roguePower: 20 }), row(9)] }, { entries: [], unmapped: [] });
    expect(zat.moveNumbers()).toEqual([7, 3, 9]);
    expect([zat.move(7)!.plusPower, zat.move(7)!.roguePower]).toEqual([null, null]);
    expect([zat.move(3)!.plusPower, zat.move(3)!.roguePower]).toEqual([2, 20]);
    expect([zat.move(9)!.plusPower, zat.move(9)!.roguePower]).toEqual([undefined, undefined]);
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
    const shots = (...rows: unknown[]) => () => extractZaTextport(files({ 'Raw/waza_param_array.json': { Table: [shotRows(...rows)] } }), 'abc');
    expect(shots(shotRow({ WazaId: 9 }))).toThrow('no row for usable move(s) 1');
    expect(shots(shotRow(), shotRow({ ChargeFrame: 11 }))).toThrow('two rows');
    expect(shots(shotRow({ EffectTime: -1 }))).toThrow('EffectTime');
    expect(() => extractZaTextport(files({ 'Raw/personal_array.json': { nope: [] } }), 'abc')).toThrow('no Table array');
  });

  test('reads the timing and range of usable moves and their variants, keeping one of two equal rows', () => {
    const rows = [shotRow(), shotRow(), shotRow({ WazaId: 1001, EffectTime: 0 }), shotRow({ WazaId: 2001 }), shotRow({ WazaId: 3001 }), shotRow({ WazaId: 2 })];
    const data = extractZaTextport(files({ 'Raw/waza_param_array.json': { Table: [shotRows(...rows)] } }), 'abc');
    expect(data.timings.map(t => t.id)).toEqual([1, 1001, 2001]);
    expect(data.timings[0]).toEqual({ id: 1, recast: 6, duration: 7.5, windUp: 10, execution: 20, range: [0.5, 2, 99] });
    const zat = new ZaTextport(data, { entries: [], unmapped: [] });
    expect(zat.timing(1, 'plus')).toEqual({ cooldown: 6, duration: 0, windUpFrames: 10, executionFrames: 20, range: { min: 0.5, max: 2, effective: 99 } });
    expect(zat.timing(2)).toBeUndefined();
    expect(zat.timing(1, 'rogue')?.cooldown).toBe(6);
  });

  test('keeps no text of the dump: every field of the extract is a number', () => {
    const data = extractZaTextport(files(), 'abc');
    const values = [...data.personal, ...data.moves, ...data.items, ...data.timings].flatMap(row => Object.values(row).flat());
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
      expect(() => zaTextportAdapter.check(value)).toThrow('za-textport');
    }
  });

  test('the committed fixture is the pinned commit with the pinned licence hash', () => {
    expect(fixture.commit).toBe(ZA_TEXTPORT_COMMIT);
    expect(fixture.files.LICENSE).toBe(ZA_TEXTPORT_LICENSE_SHA256);
  });

  test('the source manifest hashes the files read', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.3' }, { paged: {}, zaTextport: { value: fixture, fetchedAt: '2026-12-09T00:00:00.000Z' } } as never);
    expect(manifest.zaTextport).toMatchObject({ commit: ZA_TEXTPORT_COMMIT, fetched: '2026-12-09', license: { spdx: 'MIT', sha256: ZA_TEXTPORT_LICENSE_SHA256 } });
    expect(Object.keys(manifest.zaTextport!.files).sort()).toEqual([...ZA_TEXTPORT_FILES].sort());
  });
});

describe('ZaTextport', () => {
  const data: ZaTextportData = {
    repo: 'r', commit: 'c', files: {}, items: [{ id: 2, price: 600, megaShard: 0, colorfulScrew: 0, machine: -1 }, { id: 328, price: 0, megaShard: 0, colorfulScrew: 0, machine: 0 }, { id: 9, price: 0, megaShard: 540, colorfulScrew: 0, machine: -1 }],
    personal: [
      { national: 308, form: 0, debut: 1, types: [1, 13], abilities: [74, 74, 140], eggGroups: [8, 8], evYield: [0, 0, 0, 0, 0, 2], baseStats: [60, 60, 75, 60, 75, 80], evoStage: 1, baseExpAddend: 0, catchRate: 180, baseFriendship: 50 },
      { national: 308, form: 1, debut: 52, types: [0, 0], abilities: [74, 74, 140], eggGroups: [8, 15], evYield: [0, 0, 0, 0, 0, 0], baseStats: [60, 100, 85, 80, 85, 100], evoStage: 1, baseExpAddend: 0, catchRate: 45, baseFriendship: 0 },
    ],
    moves: [
      { id: 10, type: 11, power: 1, critRank: 1, heal: 50, drain: 0, recoil: 33 },
      { id: 11, type: 0, power: 90, critRank: 6, heal: 0, drain: 75, recoil: 0 },
    ],
    timings: [],
  };
  const zat = new ZaTextport(data, { entries: [{ forme: 'medicham', national: 308, form: 0 }, { forme: 'medicham-mega', national: 308, form: 1 }, { forme: 'ghost', national: 999, form: 0 }], unmapped: [] });

  test('reads a forme by its mapped number and form', () => {
    expect(zat.forme('medicham')).toEqual({
      national: 308, form: 0, newMega: false, types: ['fighting', 'psychic'], baseStats: { hp: 60, atk: 60, def: 75, spa: 60, spd: 75, spe: 80 },
      abilityNumbers: [74, 74, 140], eggGroups: ['human-like'], evYield: { spe: 2 }, catchRate: 180, baseFriendship: 50,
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
    expect(findings.filter(f => f.check === 'za-textport:forme-map').every(f => f.severity === 'error')).toBe(true);
  });
});

describe('Z-A item prices', () => {
  const itemMap = ItemMapSchema.parse(JSON.parse(readFileSync(join(root, 'tables/za-textport-items.json'), 'utf-8')));
  const zat = new ZaTextport(fixture, map, itemMap);

  test('reads the buy price, null for an item that is not sold, and undefined for an item with no row', () => {
    expect(zat.buyPrice('ultra-ball')).toBe(600);
    expect(zat.buyPrice('great-ball')).toBe(300);
    expect(zat.buyPrice('tm01')).toBeNull();
    expect(zat.buyPrice('no-such-item')).toBeUndefined();
  });

  test('the Mega Shard price is not a Pokédollar price', () => {
    const shard = fixture.items.find(row => row.megaShard > 0)!;
    expect(shard.price).toBe(0);
    const mapped = itemMap.entries.find(e => e.id === shard.id);
    if (mapped) expect(zat.buyPrice(mapped.item)).toBeNull();
  });

  test('the committed item map covers every priced or TM row of the dump, once', () => {
    expect(checkItemMap(zat, undefined)).toEqual([]);
  });

  test('the item map check fails on a priced row that is neither mapped nor listed, and on a double mapping', () => {
    const bare = new ZaTextport(fixture, map, { entries: [{ id: 2, item: 'ultra-ball' }, { id: 3, item: 'ultra-ball' }], unmapped: [] });
    const messages = checkItemMap(bare, new Set(['ultra-ball'])).map(f => f.message);
    expect(messages.some(m => m.includes('mapped from two item numbers'))).toBe(true);
    expect(messages.some(m => m.includes('neither mapped nor listed unmapped'))).toBe(true);
  });

  test('the extract keeps numbers only: id, price, Mega Shard price and TM index', () => {
    for (const row of fixture.items) expect(Object.keys(row).sort()).toEqual(['colorfulScrew', 'id', 'machine', 'megaShard', 'price']);
  });
});

describe('the Legends: Z-A base experience', () => {
  const read = (name: string) => JSON.parse(gunzipSync(readFileSync(join(root, `tests/fixtures/pipeline/${name}.json.gz`))).toString('utf-8'));
  const table = (name: string) => JSON.parse(readFileSync(join(root, `tables/${name}.json`), 'utf-8'));
  const pkhex = new Pkhex(read('pkhex') as PkhexData, PkhexFormeMapSchema.parse(table('pkhex-formes')), AbilityMapSchema.parse(table('pkhex-abilities')));
  const zat = new ZaTextport(fixture, map);
  const value = (id: string) => pkhex.zaBaseExperience(zat.forme(id)!.national, zat.forme(id)!.form);

  test('is read from personal_za, at a species row and at a forme row', () => {
    expect([value('alakazam'), value('aggron'), value('aerodactyl'), value('absol-mega-z')]).toEqual([250, 265, 181, 198]);
  });

  test('agrees with the parts the dump holds for every mapped forme', () => {
    expect(map.entries.filter(e => zat.personalRow(e.forme))).toHaveLength(514);
    expect(checkZaBaseExperience(zat, pkhex)).toEqual([]);
  });

  test('fails where the two extractions differ or personal_za has no row', () => {
    const findings = checkZaBaseExperience(zat, { zaBaseExperience: (national, form) => (national === 65 ? 225 : national === 306 ? undefined : pkhex.zaBaseExperience(national, form)) });
    expect(findings.map(f => f.message)).toContain('forme alakazam: personal_za gives 225 and the za-textport parts give 250');
    expect(findings.map(f => f.message)).toContain('forme aggron: personal_za gives no row and the za-textport parts give 265');
    expect(findings.every(f => f.severity === 'error' && f.check === 'za-base-experience')).toBe(true);
  });
});
