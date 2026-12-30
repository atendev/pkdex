import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { abilitySlots, AbilityMapSchema, checkPkhex, FormeMapSchema, gameOfGroup, GAME_GROUPS, Pkhex, PKHEX_GROUPS } from '../../scripts/history/pkhex';
import {
  decodeArceusBag, decodeArceusPp, decodeGanbaru, decodePersonal, extractPkhex, fetchPkhexSource, pkhexAdapter, PKHEX_ARCEUS_BAG_FILE, PKHEX_ARCEUS_PP_FILE, PKHEX_GANBARU_FILE, PKHEX_SHADOW_FILES, pkhexTableFile, PKHEX_WALKER_FILE, decodeWalker, PKHEX_COMMIT, PKHEX_FILES, PKHEX_GAMES, PKHEX_LICENSE_FILE, PKHEX_LICENSE_SHA256, type PkhexData, type PkhexGame,
} from '../../scripts/history/pkhexSource';
import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { SourceCache } from '../../scripts/pipeline/cache';
import { cleanupTempDirs, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const root = join(import.meta.dirname, '../..');
const fixture = JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/pkhex.json.gz'))).toString('utf-8')) as PkhexData;
const map = FormeMapSchema.parse(JSON.parse(readFileSync(join(root, 'tables/pkhex-formes.json'), 'utf-8')));
const abilities = AbilityMapSchema.parse(JSON.parse(readFileSync(join(root, 'tables/pkhex-abilities.json'), 'utf-8')));
const pkhex = new Pkhex(fixture, map, abilities);

/** Row size and species count of each table, as the layouts of the pinned commit give them. */
const SHAPE: Record<PkhexGame, [size: number, species: number]> = {
  rb: [0x1c, 151], y: [0x1c, 151], gs: [0x20, 251], c: [0x20, 251], rs: [0x1c, 386], e: [0x1c, 386], fr: [0x1c, 386], lg: [0x1c, 386],
  dp: [0x2c, 493], pt: [0x2c, 493], hgss: [0x2c, 493], bw: [0x3c, 649], b2w2: [0x4c, 649], xy: [0x40, 721], ao: [0x50, 721], sm: [0x54, 802],
  uu: [0x54, 807], gg: [0x54, 809], swsh: [0xb0, 898], bdsp: [0x44, 493], la: [0xb0, 905], sv: [0x50, 1025],
};
const blank = (game: PkhexGame, rows = SHAPE[game][1] + 1) => new Uint8Array(SHAPE[game][0] * rows);
/** A `MoveInfo8a.cs` stand-in: the PP table as the file writes it, 851 two-digit entries from 00. */
const ppSource = (entries = 851) => new TextEncoder().encode(`internal static class MoveInfo8a\n{\n    public static ReadOnlySpan<byte> PP =>\n    [\n        ${['00', ...Array.from({ length: entries - 1 }, () => '05')].join(', ')},\n    ];\n}\n`);
/** An `IGanbaru.cs` stand-in: the numbers it holds, in the shape the file writes them. */
const ganbaruSource = (o: { max?: string; table?: string; arms?: string } = {}) => new TextEncoder().encode(`public interface IGanbaru
{
    public const int TrueMax = ${o.max ?? '10'};
    public static ReadOnlySpan<byte> GanbaruMultiplier => [${o.table ?? '0, 2, 3, 4, 7, 8, 9, 14, 15, 16, 25'}];
    public static int GetBias(int iv) => iv switch
    {
        ${o.arms ?? '>= 31 => 3, >= 26 => 2, >= 20 => 1, _ => 0'}
    };
}
`);
const shadowSource = () => new TextEncoder().encode(` Shadow =\n${Array.from({ length: 40 }, (_, i) => `new(${i}, 03000, First) { Species = ${i + 1}, Level = 30, Moves = new(001,002,003,004), Location = 005 },`).join('\n')}`);

const bagSource = (general = '017, 023,\n 849') => new TextEncoder().encode(`General =>\n [ ${general}, ];\n Recipe => [ 1640,       1641 ];\n Key => [ 111, 023 ];\n Unreleased => [ 1785, // Strange Ball\n ];`);

const allFiles = (): Record<string, Uint8Array> => ({
  ...Object.fromEntries(PKHEX_GAMES.map(game => [pkhexTableFile(game), blank(game)])),
  // The Scarlet and Violet layout: the same row size and species count.
  [pkhexTableFile('za')]: blank('sv'),
  [PKHEX_WALKER_FILE]: new Uint8Array([25, 0, 8, 0, 19, 0, 0, 0, 0, 0, 0, 0]),
  [PKHEX_ARCEUS_PP_FILE]: ppSource(),
  [PKHEX_ARCEUS_BAG_FILE]: bagSource(),
  [PKHEX_GANBARU_FILE]: ganbaruSource(),
  [PKHEX_SHADOW_FILES.colosseum]: shadowSource(),
  [PKHEX_SHADOW_FILES.xd]: shadowSource(),
  [PKHEX_LICENSE_FILE]: new TextEncoder().encode('GPL'),
});

describe('decodePersonal', () => {
  test('reads a Generation 3 row at its offsets', () => {
    const bytes = blank('rs');
    const row = 25 * 0x1c;
    bytes.set([35, 55, 30, 90, 50, 40, 13, 13, 190, 112, 0x40, 0x00], row);
    bytes[row + 0x10] = 127;
    bytes[row + 0x14] = 5;
    bytes[row + 0x15] = 6;
    bytes[row + 0x16] = 9;
    const table = decodePersonal('rs', bytes);
    const at = (name: string) => table.fields.indexOf(name as never);
    const decoded = table.rows[25]!;
    expect(table.species).toBe(386);
    expect([decoded[at('hp')], decoded[at('spe')], decoded[at('spa')], decoded[at('spd')]]).toEqual([35, 90, 50, 40]);
    expect([decoded[at('type1')], decoded[at('ev')], decoded[at('gender')], decoded[at('egg1')], decoded[at('egg2')], decoded[at('ability1')]]).toEqual([13, 0x40, 127, 5, 6, 9]);
  });

  test('reads the two nibbles of a Generation 2 egg byte and the one Special of Generation 1', () => {
    const gs = blank('gs');
    gs[0x20 + 0x17] = 0x5a;
    const table = decodePersonal('gs', gs);
    expect([table.rows[1]![table.fields.indexOf('egg1')], table.rows[1]![table.fields.indexOf('egg2')]]).toEqual([0xa, 5]);
    expect(decodePersonal('rb', blank('rb')).fields).not.toContain('spd');
  });

  test('reads Generation 5 weight but not height, which is in decimetres there', () => {
    expect(decodePersonal('bw', blank('bw')).fields).not.toContain('height');
    expect(decodePersonal('bw', blank('bw')).fields).toContain('weight');
    expect(decodePersonal('xy', blank('xy')).fields).toContain('height');
  });

  test('fails on a length that is not whole rows, too few rows, a value out of range or a forme list past the table', () => {
    expect(() => decodePersonal('rs', new Uint8Array(0x1c * 387 + 1))).toThrow('not a whole number');
    expect(() => decodePersonal('rs', blank('rs', 10))).toThrow('fewer than its 386 species');
    const bad = blank('rs');
    bad[5 * 0x1c + 6] = 40;
    expect(() => decodePersonal('rs', bad)).toThrow('rs row 5: type1 is 40');
    const forms = blank('dp');
    forms[0x2c + 0x29] = 3;
    forms[0x2c + 0x2a] = 0xf0;
    forms[0x2c + 0x2b] = 0x0f;
    expect(() => decodePersonal('dp', forms)).toThrow('lists 3 formes');
  });

  test('holds only the rows in use to a range', () => {
    const bytes = blank('bw', 700);
    bytes[0x3c * 650 + 0x16] = 255;
    expect(() => decodePersonal('bw', bytes)).not.toThrow();
  });
});

describe('decodeArceusPp', () => {
  test('reads the numbers of the PP array literal and nothing else', () => {
    const pp = decodeArceusPp(ppSource());
    expect(pp).toHaveLength(851);
    expect(pp.slice(0, 3)).toEqual([0, 5, 5]);
  });

  test('fails on a file with no table, a non-number, a wrong length, a first entry that is not 0 or a PP above 64', () => {
    const text = (body: string) => new TextEncoder().encode(`PP =>\n[ ${body} ]`);
    expect(() => decodeArceusPp(new TextEncoder().encode('class X {}'))).toThrow('holds no PP table');
    expect(() => decodeArceusPp(text('00, xx'))).toThrow('is not a number');
    expect(() => decodeArceusPp(text('00, 05'))).toThrow('holds 2 PP entries');
    expect(() => decodeArceusPp(text(['05', ...Array.from({ length: 850 }, () => '05')].join(', ')))).toThrow('index 0 is not 0');
    expect(() => decodeArceusPp(text(['00', '99', ...Array.from({ length: 849 }, () => '05')].join(', ')))).toThrow('above 64');
  });

  test('the committed fixture holds the table, and Flamethrower\'s PP is 10', () => {
    expect(fixture.arceusMovePp).toHaveLength(851);
    expect(fixture.arceusMovePp[53]).toBe(10);
    expect(pkhex.arceusPp(53)).toBe(10);
    expect(pkhex.arceusPp(0)).toBeUndefined();
    expect(pkhex.arceusPp(5000)).toBeUndefined();
  });
});

describe('decodeArceusBag', () => {
  test('reads the numbers of the three bag lists, ascending, each once', () => {
    expect(decodeArceusBag(bagSource())).toEqual([17, 23, 111, 849, 1640, 1641]);
  });

  test('fails on a missing list or an entry that is not a number', () => {
    expect(() => decodeArceusBag(new TextEncoder().encode('General => [ 1 ]; Key => [ 2 ];'))).toThrow('holds no Recipe list');
    expect(() => decodeArceusBag(bagSource('17, Potion'))).toThrow('is not a number');
  });
});

describe('decodeGanbaru', () => {
  test('reads the multiplier of each level, the IV bands and the highest level', () => {
    expect(decodeGanbaru(ganbaruSource())).toEqual({
      multiplier: [0, 2, 3, 4, 7, 8, 9, 14, 15, 16, 25],
      bias: [{ minIv: 31, level: 3 }, { minIv: 26, level: 2 }, { minIv: 20, level: 1 }, { minIv: 0, level: 0 }],
      trueMax: 10,
    });
  });

  test('fails on a shape it does not understand', () => {
    expect(() => decodeGanbaru(new TextEncoder().encode('class X {}'))).toThrow('holds no TrueMax');
    expect(() => decodeGanbaru(new TextEncoder().encode('public const int TrueMax = 10;'))).toThrow('holds no GanbaruMultiplier');
    expect(() => decodeGanbaru(new TextEncoder().encode('public const int TrueMax = 1; GanbaruMultiplier => [0, 1];'))).toThrow('holds no GetBias');
    expect(() => decodeGanbaru(ganbaruSource({ table: '0, 2, x' }))).toThrow('is not a number');
    expect(() => decodeGanbaru(ganbaruSource({ max: '9' }))).toThrow('11 multipliers for a TrueMax of 9');
    expect(() => decodeGanbaru(ganbaruSource({ arms: '>= 31 => 3, _ => 0, >= 5 => 1' }))).toThrow('arm after its catch-all');
    expect(() => decodeGanbaru(ganbaruSource({ arms: '>= 26 => 2, >= 31 => 3, _ => 0' }))).toThrow('do not fall');
    expect(() => decodeGanbaru(ganbaruSource({ arms: '>= 31 => 3, >= 20 => 1' }))).toThrow('no catch-all');
    expect(() => decodeGanbaru(ganbaruSource({ arms: '>= 31 => 3, < 20 => 1, _ => 0' }))).toThrow('is not understood');
  });
});

describe('decodeWalker', () => {
  test('reads the species and the moves of each slot, and drops empty move places', () => {
    expect(decodeWalker(new Uint8Array([25, 0, 8, 0, 19, 0, 57, 0, 0, 0, 0, 0]))).toEqual([{ species: 25, level: 8, gender: 0, moves: [19, 57] }]);
  });

  test('fails on a part slot and on a slot with no move', () => {
    expect(() => decodeWalker(new Uint8Array(11))).toThrow('12-byte slots');
    expect(() => decodeWalker(new Uint8Array([25, 0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0]))).toThrow('with 0 moves');
  });
});

describe('extractPkhex', () => {
  test('reads every table and hashes every file', () => {
    const data = extractPkhex(allFiles(), 'abc');
    expect(data.commit).toBe('abc');
    expect(Object.keys(data.games)).toEqual([...PKHEX_GAMES]);
    expect(Object.keys(data.files).sort()).toEqual([...PKHEX_FILES].sort());
  });

  test('fails on a missing file', () => {
    const files = allFiles();
    delete files[pkhexTableFile('sv')];
    expect(() => extractPkhex(files, 'abc')).toThrow('personal_sv: is missing');
  });

  test('keeps numbers only', () => {
    const { games } = extractPkhex(allFiles(), 'abc');
    const values = Object.values(games).flatMap(table => table.rows.flat());
    expect(values.every(v => typeof v === 'number')).toBe(true);
  });
});

describe('fetchPkhexSource', () => {
  test('fetches once, reads the cache after, and refuses another commit, licence or an empty table', async () => {
    const dir = await tempDir();
    let calls = 0;
    const fetchPkhex = async () => { calls++; return fixture; };
    await fetchPkhexSource({ cache: new SourceCache({ dir }), fetchPkhex });
    const again = await fetchPkhexSource({ cache: new SourceCache({ dir, mode: 'offline' }), fetchPkhex });
    expect(again.value.commit).toBe(PKHEX_COMMIT);
    expect(calls).toBe(1);

    const bad: PkhexData[] = [
      { ...fixture, commit: 'x' },
      { ...fixture, files: { ...fixture.files, [PKHEX_LICENSE_FILE]: 'x' } },
      { ...fixture, arceusMovePp: [] },
      { ...fixture, games: { ...fixture.games, sv: { ...fixture.games.sv, rows: [] } } },
    ];
    for (const value of bad) {
      const cache = new SourceCache({ dir: await tempDir() });
      expect(() => pkhexAdapter.check(value)).toThrow('PKHeX');
    }
  });

  test('the committed fixture is the pinned commit with the pinned licence hash and holds every table', () => {
    expect(fixture.commit).toBe(PKHEX_COMMIT);
    expect(fixture.files[PKHEX_LICENSE_FILE]).toBe(PKHEX_LICENSE_SHA256);
    expect(Object.keys(fixture.games)).toEqual([...PKHEX_GAMES]);
  });

  test('the source manifest hashes the files read, apart from the licence', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.3' }, { paged: {}, pkhex: { value: fixture, fetchedAt: '2026-12-09T00:00:00.000Z' } } as never);
    expect(manifest.pkhex).toMatchObject({ commit: PKHEX_COMMIT, fetched: '2026-12-09', license: { spdx: 'GPL-3.0-or-later', file: PKHEX_LICENSE_FILE, sha256: PKHEX_LICENSE_SHA256 } });
    expect(Object.keys(manifest.pkhex!.files).sort()).toEqual(PKHEX_FILES.filter(file => file !== PKHEX_LICENSE_FILE).sort());
  });
});

describe('groups', () => {
  test('each group belongs to one game, and Let\'s Go is read from its own table', () => {
    expect(PKHEX_GROUPS.length).toBe(new Set(PKHEX_GROUPS).size);
    expect(gameOfGroup('red-blue')).toBe('rb');
    expect(gameOfGroup('lets-go-pikachu-lets-go-eevee')).toBe('gg');
    expect(gameOfGroup('legends-za')).toBeUndefined();
    expect(PKHEX_GAMES.filter(game => GAME_GROUPS[game].length === 0)).toEqual(['lg']);
  });
});

describe('Pkhex', () => {
  test('reads Pikachu across the generations', () => {
    expect(pkhex.forme('pikachu', 'red-blue')).toMatchObject({ types: ['electric'], baseStats: { hp: 35, atk: 55, def: 30, spa: 50, spd: 50, spe: 90 }, growthRate: 'medium' });
    expect(pkhex.forme('pikachu', 'red-blue')?.eggGroups).toBeUndefined();
    expect(pkhex.forme('pikachu', 'red-blue')?.abilityNumbers).toBeUndefined();
    expect(pkhex.forme('pikachu', 'sun-moon')).toMatchObject({
      evYield: { spe: 2 }, eggGroups: ['field', 'fairy'], genderRatio: { female: 4 }, height: 0.4, weight: 6, baseFriendship: 70, hatchCycles: 10, abilityNumbers: [9, 9, 31],
    });
    expect(pkhex.forme('pikachu', 'legends-arceus')).toMatchObject({ baseFriendship: 50, catchRate: 145 });
  });

  test('reads the later formes of a species by the table\'s own pointer', () => {
    expect(pkhex.forme('ogerpon-wellspring', 'scarlet-violet')).toMatchObject({ national: 1017, form: 1 });
    expect(pkhex.forme('ogerpon-wellspring', 'scarlet-violet')?.types).toContain('water');
  });

  test('has no row for an unmapped forme, a group with no table or a forme a table lacks', () => {
    expect(pkhex.forme('nope', 'scarlet-violet')).toBeUndefined();
    expect(pkhex.forme('pikachu', 'legends-za')).toBeUndefined();
    expect(pkhex.forme('ogerpon-wellspring', 'red-blue')).toBeUndefined();
  });

  test('tells which game yields effort points', () => {
    expect(pkhex.hasEffortYield('rb')).toBe(false);
    expect(pkhex.hasEffortYield('rs')).toBe(true);
  });

  test('a table yield alone does not show the game uses effort points: Let\'s Go yields on every species row, Meltan and Melmetal included', () => {
    const yields = (row: number[] | undefined) => (row?.[pkhex.table('gg').fields.indexOf('ev')] ?? 0) & 0xfff;
    expect(pkhex.hasEffortYield('gg')).toBe(true);
    const table = pkhex.table('gg');
    expect(table.rows.slice(1, table.species + 1).every(row => yields(row) > 0)).toBe(true);
    expect([yields(pkhex.row('gg', 808, 0)), yields(pkhex.row('gg', 809, 0))].every(v => v > 0)).toBe(true);
  });

  test('leaves out the fields of an unread row', () => {
    const deoxys = pkhex.forme('deoxys', 'ruby-sapphire');
    expect(deoxys?.types).toBeUndefined();
    expect(deoxys?.baseStats).toBeUndefined();
    expect(pkhex.isUnread('deoxys', 'rs', 'types')).toBe(true);
    expect(pkhex.isUnread('deoxys', 'sv', 'types')).toBe(false);
  });

  test('leaves out only the catch rate of the two Yellow rows that hold a held item number', () => {
    for (const id of ['pikachu', 'kadabra']) {
      expect(pkhex.forme(id, 'yellow')?.catchRate).toBeUndefined();
      expect(pkhex.forme(id, 'yellow')?.baseExperience).toBe(pkhex.forme(id, 'red-blue')!.baseExperience!);
    }
    expect(pkhex.forme('dragonite', 'yellow')?.catchRate).toBe(9);
  });

  test('the Z-A and Mega Dimension groups have no table', () => {
    expect(pkhex.forme('bulbasaur', 'mega-dimension')).toBeUndefined();
  });
});

describe('abilitySlots', () => {
  const forme = (...numbers: [number, number, number]) => ({ game: 'sm', national: 25, form: 0, abilityNumbers: numbers }) as never;
  test('names the slots and drops a repeat or an empty slot', () => {
    expect(abilitySlots(forme(9, 9, 31), abilities)).toEqual({ '0': 'static', '1': undefined, H: 'lightning-rod' });
    expect(abilitySlots(forme(65, 34, 0), abilities)).toEqual({ '0': 'overgrow', '1': 'chlorophyll', H: undefined });
    expect(abilitySlots(forme(65, 0, 65), abilities)).toEqual({ '0': 'overgrow', '1': undefined, H: undefined });
  });

  test('has no slots for a table without abilities or a number with no id', () => {
    expect(abilitySlots({ game: 'rb', national: 1, form: 0 } as never, abilities)).toBeUndefined();
    expect(abilitySlots(forme(9999, 0, 0), abilities)).toEqual({ '0': undefined, '1': undefined, H: undefined });
  });
});

describe('the committed tables', () => {
  test('the Embody Aspect abilities have distinct numbers', () => {
    const ids = ['teal', 'hearthflame', 'wellspring', 'cornerstone'].map(mask => Object.entries(abilities.numbers).find(([, id]) => id === `embody-aspect-${mask}`)?.[0]);
    expect(ids).toEqual(['301', '302', '303', '304']);
  });

  test('every mapped forme appears once and every unread entry names a mapped forme', () => {
    const forme = map.entries.map(e => e.forme);
    expect(new Set(forme).size).toBe(forme.length);
    for (const entry of map.unread) expect(forme).toContain(entry.forme);
  });
});

describe('checkPkhex', () => {
  const formes = { pikachu: { id: 'pikachu', species: 'pikachu' }, bulbasaur: { id: 'bulbasaur', species: 'bulbasaur' } };
  const species = { pikachu: { id: 'pikachu', num: 25 }, bulbasaur: { id: 'bulbasaur', num: 1 } };
  const tiny = new Pkhex(fixture, { entries: [{ forme: 'pikachu', national: 25, form: 0 }, { forme: 'bulbasaur', national: 1, form: 0 }], unmapped: [], unread: [] }, abilities);
  const input = {
    pkhex: tiny, formes, species,
    rosters: { 'red-blue': { formes: { present: ['pikachu', 'bulbasaur'] } }, 'sun-moon': { formes: { present: ['pikachu', 'bulbasaur'] } } },
    abilityIds: new Set(Object.values(abilities.numbers)),
  };

  test('passes when the map, the rosters and the abilities agree', () => {
    expect(checkPkhex(input)).toEqual([]);
  });

  test('names a forme that is mapped but is no forme, a wrong species number and a roster forme the map lacks', () => {
    const wrong = new Pkhex(fixture, { entries: [{ forme: 'pikachu', national: 26, form: 0 }, { forme: 'ghost', national: 25, form: 0 }], unmapped: [], unread: [] }, abilities);
    const messages = checkPkhex({ ...input, pkhex: wrong }).map(f => f.message);
    expect(messages).toContain('ghost is mapped but is no forme');
    expect(messages).toContain('pikachu maps to national number 26, but its species has number 25');
    expect(messages).toContain('bulbasaur is on the rb roster and neither mapped nor listed unmapped');
  });

  test('names an ability number with no id', () => {
    const none = new Pkhex(fixture, tiny.map, { numbers: { '9': 'static' } });
    const messages = checkPkhex({ ...input, pkhex: none }).map(f => f.message);
    expect(messages.some(m => m.includes('which the ability table has no id for'))).toBe(true);
  });
});
