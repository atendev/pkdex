import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { abilitySlots, AbilityMapSchema, checkXdCode, EFFECT_CHECK_EXCEPTIONS, effectFields, FormeMapSchema, MoveMapSchema, XdCode } from '../../scripts/history/xdCode';
import {
  decodeColosseumMoves, XDCODE_COLOSSEUM_MOVE_ROWS, XDCODE_COLOSSEUM_MOVES_FILE, decodeEffects, decodeMoves, decodeSpecies, extractXdCode, fetchXdCodeSource, XDCODE_COMMIT, XDCODE_EFFECT_ROWS, XDCODE_EFFECTS_FILE, XDCODE_FILES, XDCODE_LICENSE_FILE, XDCODE_LICENSE_SHA256, XDCODE_MOVES_FILE, XDCODE_MOVE_ROWS,
  XDCODE_SPECIES_FILE, XDCODE_SPECIES_ROWS, type XdCodeData,
} from '../../scripts/history/xdCodeSource';
import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { SourceCache } from '../../scripts/pipeline/cache';
import { cleanupTempDirs, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const root = join(import.meta.dirname, '../..');
const read = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf-8')) as unknown;
const fixture = JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/xdcode.json.gz'))).toString('utf-8')) as XdCodeData;
const formeMap = FormeMapSchema.parse(read('tables/xd-code-formes.json'));
const moveMap = MoveMapSchema.parse(read('tables/xd-code-moves.json'));
const abilities = AbilityMapSchema.parse(read('tables/xd-code-abilities.json'));
const xd = new XdCode(fixture, formeMap, moveMap, abilities);

const moveRow = (over: Record<string, unknown> = {}) => ({
  HMFlag: false, accuracy: 100, basePower: 40, category: { Value: 0 }, contactFlag: true, description: 'text', displaysTypeMatchUpInSummaryScreenFlag: 1, effect: 0, effectAccuracy: 0,
  kingsRockFlag: true, magicCoatFlag: false, mirrorMoveFlag: true, moveAnimation: 1, name: 'POUND', pp: 35, priority: 0, protectFlag: true, snatchFlag: false, soundBasedFlag: false,
  target: { Value: 0 }, type: { Value: 0 }, ...over,
});
const speciesRow = (over: Record<string, unknown> = {}) => ({
  ability1: 65, ability2: 0, attack: 49, baseExp: 64, baseHappiness: 70, catchRate: 45, cry: 1, defense: 49, evolutions: [], face: 1, genderRatio: 31, heldItem1: 0, heldItem2: 0, hp: 45,
  learnableTMs: [], learnableTutorMoves: [], levelUpMoves: [], levelUpRate: 3, model: 1, name: 'BULBASAUR', 'sp.attack': 65, 'sp.defense': 65, species: 1, speed: 45, type1: 12, type2: 3, ...over,
});
const moveText = (rows = XDCODE_MOVE_ROWS, over: Record<string, unknown> = {}) => JSON.stringify(Array.from({ length: rows }, () => moveRow(over)));
const speciesText = (rows = XDCODE_SPECIES_ROWS, over: Record<string, unknown> = {}) => JSON.stringify(Array.from({ length: rows }, () => speciesRow(over)));
/** The effects export as the tool writes it: a list of descriptions with a trailing comma, which is not valid JSON. */
const colosseumText = (names: string[] = Array.from({ length: XDCODE_COLOSSEUM_MOVE_ROWS }, (_, i) => (i === 0 ? '-' : i === 356 ? 'Shadow Rush' : i === 357 ? '????' : 'Pound'))) =>
  `${JSON.stringify(names).slice(0, -1)},\n]`;
const effectsText = (over: Record<number, string> = {}) => `[${Array.from({ length: XDCODE_EFFECT_ROWS }, (_, i) => `\t\t"${over[i] ?? `unused - ${i}`}"`).join(',\n')},\n]`;
const allFiles = (): Record<string, Uint8Array> => ({
  [XDCODE_MOVES_FILE]: new TextEncoder().encode(moveText()),
  [XDCODE_SPECIES_FILE]: new TextEncoder().encode(speciesText()),
  [XDCODE_EFFECTS_FILE]: new TextEncoder().encode(effectsText()),
  [XDCODE_COLOSSEUM_MOVES_FILE]: new TextEncoder().encode(colosseumText()),
  [XDCODE_LICENSE_FILE]: new TextEncoder().encode('GPL'),
});

describe('decodeMoves', () => {
  test('reads a row into numbers and drops its name and description', () => {
    const table = decodeMoves(moveText());
    const at = (name: string) => table.fields.indexOf(name as never);
    const row = table.rows[3]!;
    expect(table.rows).toHaveLength(XDCODE_MOVE_ROWS);
    expect([row[at('pp')], row[at('power')], row[at('accuracy')], row[at('contact')], row[at('mirrorMove')], row[at('sound')]]).toEqual([35, 40, 100, 1, 1, 0]);
    expect(JSON.stringify(table)).not.toContain('POUND');
    expect(JSON.stringify(table)).not.toContain('text');
    expect(table.rows.flat().every(v => typeof v === 'number')).toBe(true);
  });

  test('fails on a wrong row count, another key set, a flag that is no boolean or a value out of range', () => {
    expect(() => decodeMoves(moveText(10))).toThrow('holds 10 rows');
    expect(() => decodeMoves(JSON.stringify(Array.from({ length: XDCODE_MOVE_ROWS }, () => ({ ...moveRow(), extra: 1 }))))).toThrow('holds keys');
    expect(() => decodeMoves(moveText(XDCODE_MOVE_ROWS, { contactFlag: 1 }))).toThrow('not a boolean');
    expect(() => decodeMoves(moveText(XDCODE_MOVE_ROWS, { accuracy: 101 }))).toThrow('accuracy is 101');
    expect(() => decodeMoves(moveText(XDCODE_MOVE_ROWS, { type: { Value: 18 } }))).toThrow('type is');
  });
});

describe('decodeSpecies', () => {
  test('reads the stats, types, abilities and rates, and leaves the names, learnsets and models behind', () => {
    const table = decodeSpecies(speciesText());
    const at = (name: string) => table.fields.indexOf(name as never);
    const row = table.rows[1]!;
    expect(table.rows).toHaveLength(XDCODE_SPECIES_ROWS);
    expect([row[at('hp')], row[at('spa')], row[at('type1')], row[at('type2')], row[at('ability1')], row[at('catchRate')], row[at('levelUpRate')]]).toEqual([45, 65, 12, 3, 65, 45, 3]);
    expect(JSON.stringify(table)).not.toContain('BULBASAUR');
  });

  test('fails on a wrong row count, another key set or a value out of range', () => {
    expect(() => decodeSpecies(speciesText(3))).toThrow('holds 3 rows');
    expect(() => decodeSpecies(JSON.stringify(Array.from({ length: XDCODE_SPECIES_ROWS }, () => ({ ...speciesRow(), extra: 1 }))))).toThrow('holds keys');
    expect(() => decodeSpecies(speciesText(XDCODE_SPECIES_ROWS, { levelUpRate: 6 }))).toThrow('levelUpRate is 6');
  });
});

describe('decodeColosseumMoves', () => {
  test('keeps one ID per slot, with none for an unnamed one', () => {
    const keys = decodeColosseumMoves(colosseumText());
    expect([keys[0], keys[1], keys[356], keys[357]]).toEqual(['', 'pound', 'shadow-rush', '']);
  });

  test('rejects a list of another length or with no Shadow move', () => {
    expect(() => decodeColosseumMoves('["-",]')).toThrow('holds 1 entries');
    expect(() => decodeColosseumMoves(colosseumText(Array.from({ length: XDCODE_COLOSSEUM_MOVE_ROWS }, (_, i) => (i < 356 ? 'Pound' : '-'))))).toThrow('names no Shadow move');
  });
});

describe('extractXdCode', () => {
  test('reads both exports and hashes the three files', () => {
    const data = extractXdCode(allFiles(), 'abc');
    expect(data.commit).toBe('abc');
    expect(Object.keys(data.files).sort()).toEqual([...XDCODE_FILES].sort());
  });

  test('keeps only the effect numbers whose description is a harsh stat drop, and no text', () => {
    const data = extractXdCode(allFiles(), 'abc');
    expect(data.harshlyLowers).toEqual([]);
    const some = decodeEffects(effectsText({ 59: 'harshly lowers foes defense', 214: 'harshly lowers foes evasion', 215: 'changes weather to shadow sky', 62: ' harshly lowers foes special defense' }));
    expect(some).toEqual([[59, 1], [62, 4], [214, 6]]);
    expect(JSON.stringify(some)).not.toContain('harshly');
  });

  test('fails on an effects file with another length or a non-string entry', () => {
    expect(() => decodeEffects('["a",\n]')).toThrow('not 218');
    expect(() => decodeEffects(effectsText().replace('"unused - 3"', '3'))).toThrow('not a string');
  });

  test('fails on a missing file', () => {
    const files = allFiles();
    delete files[XDCODE_SPECIES_FILE];
    expect(() => extractXdCode(files, 'abc')).toThrow('is missing');
  });
});

describe('fetchXdCodeSource', () => {
  test('fetches once, reads the cache after, and refuses another commit, licence or table length', async () => {
    const dir = await tempDir();
    let calls = 0;
    const fetchXdCode = async () => { calls++; return fixture; };
    await fetchXdCodeSource({ cache: new SourceCache({ dir }), fetchXdCode });
    const again = await fetchXdCodeSource({ cache: new SourceCache({ dir, mode: 'offline' }), fetchXdCode });
    expect(again.value.commit).toBe(XDCODE_COMMIT);
    expect(calls).toBe(1);

    const bad: XdCodeData[] = [
      { ...fixture, commit: 'x' },
      { ...fixture, files: { ...fixture.files, [XDCODE_LICENSE_FILE]: 'x' } },
      { ...fixture, moves: { ...fixture.moves, rows: fixture.moves.rows.slice(1) } },
    ];
    for (const value of bad) {
      const cache = new SourceCache({ dir: await tempDir() });
      expect(fetchXdCodeSource({ cache, fetchXdCode: async () => value })).rejects.toThrow('XD-Code');
    }
  });

  test('the committed fixture is the pinned commit with the pinned licence hash and holds numbers only', () => {
    expect(fixture.commit).toBe(XDCODE_COMMIT);
    expect(fixture.files[XDCODE_LICENSE_FILE]).toBe(XDCODE_LICENSE_SHA256);
    expect(fixture.moves.rows).toHaveLength(XDCODE_MOVE_ROWS);
    expect(fixture.species.rows).toHaveLength(XDCODE_SPECIES_ROWS);
    expect([...fixture.moves.rows, ...fixture.species.rows].flat().every(v => typeof v === 'number')).toBe(true);
  });

  test('the source manifest hashes the files read, apart from the licence', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.2' }, { paged: {}, xdCode: { value: fixture, fetchedAt: '2026-12-09T00:00:00.000Z' } } as never);
    expect(manifest.xdCode).toMatchObject({ commit: XDCODE_COMMIT, fetched: '2026-12-09', license: { spdx: 'GPL-2.0', file: XDCODE_LICENSE_FILE, sha256: XDCODE_LICENSE_SHA256 } });
    expect(Object.keys(manifest.xdCode!.files).sort()).toEqual(XDCODE_FILES.filter(file => file !== XDCODE_LICENSE_FILE).sort());
  });
});

describe('XdCode', () => {
  test('reads Bulbasaur, Celebi and a Generation 3 species from the rows the map gives', () => {
    expect(xd.forme('bulbasaur')).toMatchObject({ types: ['grass', 'poison'], baseStats: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 }, growthRate: 'medium-slow' });
    expect(xd.forme('treecko')).toMatchObject({ types: ['grass'], baseStats: { hp: 40, atk: 45, def: 35, spa: 65, spd: 55, spe: 70 } });
    expect(xd.forme('bulbasaur')?.genderRatio).toEqual({ female: 1 });
    expect(xd.forme('mewtwo')?.genderRatio).toBe('genderless');
  });

  test('has no row for an unmapped forme, and none for a forme that is not in the game', () => {
    expect(xd.forme('nope')).toBeUndefined();
    expect(xd.forme('pikachu-gmax')).toBeUndefined();
    expect(xd.speciesRow(['nope'], () => true)).toBeUndefined();
  });

  test('takes the first forme of a species that the game has', () => {
    expect(xd.speciesRow(['nope', 'bulbasaur'], () => true)?.row).toBe(xd.forme('bulbasaur')?.row);
    expect(xd.speciesRow(['bulbasaur'], () => false)).toBeUndefined();
  });

  test('reads Pound and Shadow Rush', () => {
    expect(xd.move('pound')).toMatchObject({ type: 'normal', power: 40, accuracy: 100, pp: 35, priority: 0 });
    expect(xd.move('shadow-rush')).toMatchObject({ power: 55, accuracy: 100, pp: 5, priority: 0 });
  });

  test('reads a negative priority and a move with no accuracy or fixed power', () => {
    expect(xd.move('counter')?.priority).toBe(-5);
    expect(xd.move('swift')?.accuracy).toBe('always');
    expect(xd.move('swords-dance')?.power).toBeNull();
  });

  test('names the flags the table holds, sorted', () => {
    expect(xd.move('pound')?.flags).toEqual(['contact', 'mirror', 'protect']);
    expect(xd.move('shadow-rush')?.flags).toEqual(expect.arrayContaining(['contact']));
  });

  test('reads the 18 Shadow moves and no row past them', () => {
    const shadows = moveMap.entries.filter(e => e.row >= 356 && e.row <= 373);
    expect(shadows).toHaveLength(18);
    for (const { move } of shadows) expect(xd.move(move)).toBeDefined();
  });
});

describe('effectFields with the effects file', () => {
  test('reads Shadow Mist as a two-stage evasion drop, because the file calls effect 214 "harshly lowers foes evasion"', () => {
    expect(xd.harshlyLowers.get(214)).toBe('evasion');
    expect(effectFields(xd.move('shadow-mist')!, xd.harshlyLowers)).toEqual({ critRatio: 1, statChanges: [{ stat: 'evasion', stages: -2, target: 'target' }] });
  });

  test('leaves Shadow End (48, a 25% recoil of unstated size), Sky, Shed and Half unread, and the file names the same stats as the verified reading of 59', () => {
    for (const id of ['shadow-end', 'shadow-sky', 'shadow-shed', 'shadow-half']) expect(effectFields(xd.move(id)!, xd.harshlyLowers)).toBeUndefined();
    expect(xd.harshlyLowers.get(59)).toBe('def');
    expect(effectFields(xd.move('screech')!, xd.harshlyLowers)).toEqual(effectFields(xd.move('screech')!));
  });
});

describe('effectFields', () => {
  const at = (id: string) => effectFields(xd.move(id)!);
  test('reads the effect numbers that ordinary moves share, and nothing else', () => {
    expect(at('pound')).toEqual({ critRatio: 1 });
    expect(at('shadow-rush')).toEqual({ critRatio: 1 });
    expect(at('shadow-end')).toBeUndefined();
    expect(at('shadow-sky')).toBeUndefined();
    expect(at('shadow-mist')).toBeUndefined();
    const burn = at('shadow-fire');
    expect(burn?.ailments?.[0]).toMatchObject({ status: 'brn', target: 'target' });
  });

  test('names Waterfall as the one move whose @pkmn effect the table does not share', () => {
    expect([...EFFECT_CHECK_EXCEPTIONS]).toEqual(['waterfall']);
  });
});

describe('abilitySlots', () => {
  const forme = (a: number, b: number) => ({ abilityNumbers: [a, b] }) as never;
  test('names the slots and drops a repeat or an empty slot', () => {
    expect(abilitySlots(forme(65, 0), abilities)).toEqual({ '0': 'overgrow', '1': undefined });
    expect(abilitySlots(forme(65, 65), abilities)).toEqual({ '0': 'overgrow', '1': undefined });
    expect(abilitySlots(forme(65, 34), abilities)).toEqual({ '0': 'overgrow', '1': 'chlorophyll' });
  });

  test('numbers Air Lock 77, one past PokeAPI, and has no id for an unused number', () => {
    expect(abilities.numbers['77']).toBe('air-lock');
    expect(abilities.numbers['76']).toBeUndefined();
    expect(abilitySlots(forme(9999, 0), abilities)).toEqual({ '0': undefined, '1': undefined });
  });
});

describe('the committed tables', () => {
  test('every mapped forme and move appears once', () => {
    const formes = formeMap.entries.map(e => e.forme);
    const moves = moveMap.entries.map(e => e.move);
    expect(new Set(formes).size).toBe(formes.length);
    expect(new Set(moves).size).toBe(moves.length);
  });

  test('the rows read and the rows listed unread cover each table once', () => {
    const count = (entries: { row: number }[], unread: { from: number; to: number }[]) => entries.length + unread.reduce((n, r) => n + r.to - r.from + 1, 0);
    expect(count(formeMap.entries, formeMap.unread)).toBe(XDCODE_SPECIES_ROWS);
    expect(count(moveMap.entries, moveMap.unread)).toBe(XDCODE_MOVE_ROWS);
  });

  test('the Gen 3 species rows after 251 are in internal order, not national', () => {
    expect(formeMap.entries.find(e => e.forme === 'treecko')?.row).not.toBe(252);
    expect(formeMap.entries.find(e => e.forme === 'bulbasaur')?.row).toBe(1);
  });
});

describe('checkXdCode', () => {
  const formes = Object.fromEntries(formeMap.entries.map(e => [e.forme, { id: e.forme, species: e.forme }]));
  const speciesOf = Object.fromEntries(Object.keys(formes).map(id => [id, { id, num: 0 }]));
  const moves = Object.fromEntries(moveMap.entries.map(e => [e.move, { id: e.move, num: e.row, type: e.row >= 356 ? 'shadow' : 'normal', introducedIn: e.row >= 356 ? 3 : 1 }]));
  const input = { xd, formes, species: speciesOf, moves, abilityIds: new Set(Object.values(abilities.numbers)), gen3Effects: () => undefined };

  test('names a mapped move that is no move and a Shadow move with no row', () => {
    const lacking = { ...moves } as Record<string, unknown>;
    delete lacking['shadow-rush'];
    const messages = checkXdCode({ ...input, moves: lacking as never }).map(f => f.message);
    expect(messages).toContain('shadow-rush is mapped but is no move');
  });

  test('names an ordinary move whose number is not its row', () => {
    const wrong = { ...moves, pound: { ...moves.pound!, num: 2 } };
    expect(checkXdCode({ ...input, moves: wrong as never }).map(f => f.message).some(m => m.includes('pound maps to row 1, but its move number is 2'))).toBe(true);
  });

  test('names an effect number that gives other fields than the ordinary moves sharing it', () => {
    const messages = checkXdCode({ ...input, gen3Effects: () => ({ critRatio: 2 }) }).map(f => f.message);
    expect(messages.some(m => m.includes('is read as'))).toBe(true);
  });
});
