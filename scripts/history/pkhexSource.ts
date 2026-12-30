import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { licensedRecord, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';

const execFileAsync = promisify(execFile);

export const PKHEX_REPO_URL = 'https://github.com/kwsch/PKHeX.git';
/** `Small updates (#4922)`, 2026-12-05. */
export const PKHEX_COMMIT = 'cd20cbed02fb817663cd52ee711418a5d4563a4c';
/** SHA-256 of the repository's `LICENSE` at the pinned commit: the GNU GPL version 3 text. */
export const PKHEX_LICENSE_SHA256 = 'ccb349b4132ed7737f25e5adebfe61f3d52dca33708df1e50352320438d1d4c2';
export const PKHEX_LICENSE_FILE = 'LICENSE';
export const PKHEX_TABLE_DIR = 'PKHeX.Core/Resources/byte/personal';

/**
 * The games whose personal table is read in full, in release order. Legends: Z-A is not one: `zaTextport.ts` reads its table from
 * za-textport's named fields, and only its base experience and alpha moves, which that dump does not store, are read from `personal_za` (`za`).
 */
export const PKHEX_GAMES = ['rb', 'y', 'gs', 'c', 'rs', 'e', 'fr', 'lg', 'dp', 'pt', 'hgss', 'bw', 'b2w2', 'xy', 'ao', 'sm', 'uu', 'gg', 'swsh', 'bdsp', 'la', 'sv'] as const;
export type PkhexGame = (typeof PKHEX_GAMES)[number];

/** The only files read: one binary table per game, plus the licence. No text file is read, so no game text ships (spec 6). */
export const pkhexTableFile = (game: PkhexGame | 'za'): string => `${PKHEX_TABLE_DIR}/personal_${game}`;
/**
 * The one C# file read. It holds a numeric table, `MoveInfo8a.PP`: the base PP of each Legends: Arceus move by move number. Only the numbers of that
 * array literal are read, in `decodeArceusPp`; no code is kept (ADR 0005, 2026-12-10, batch C).
 */
export const PKHEX_ARCEUS_PP_FILE = 'PKHeX.Core/Moves/MoveInfo8a.cs';
/**
 * The other C# file read. It holds the effort level rules of Legends: Arceus: the stat multiplier of each level, the IV thresholds of the starting level and the highest
 * level. Only those numbers are read, in `decodeGanbaru`; no code is kept (ticket 124, ADR 0005).
 */
export const PKHEX_GANBARU_FILE = 'PKHeX.Core/PKM/Interfaces/IGanbaru.cs';
/**
 * The Colosseum and XD Shadow Pokémon of PKHeX's encounter lists. Only the species, level, heart gauge, move numbers and location number of each `EncounterShadow3` entry are read, in
 * `decodeShadow`; no code and no trainer name is kept (ticket 128, ADR 0005).
 */
export const PKHEX_SHADOW_FILES = {
  colosseum: 'PKHeX.Core/Legality/Encounters/Data/Gen3/Encounters3Colo.cs',
  xd: 'PKHeX.Core/Legality/Encounters/Data/Gen3/Encounters3XD.cs',
} as const;
/**
 * The Legends: Arceus bag lists. Only the item numbers of its `General`, `Recipe` and `Key` arrays are read, in `decodeArceusBag`; no code is kept (ticket 157,
 * ADR 0005).
 */
export const PKHEX_ARCEUS_BAG_FILE = 'PKHeX.Core/Items/ItemStorage8LA.cs';
/**
 * The Pokéwalker encounter file. Only the species and the four move numbers of each 12-byte slot are read, in `decodeWalker` (ADR 0005). Level and gender are left
 * for the encounter records.
 */
export const PKHEX_WALKER_FILE = 'PKHeX.Core/Resources/legality/wild/Gen4/encounter_walker4.pkl';
// The trailing tag changes when a decoder reads more, so an older cached extract is not reused.
const PKHEX_DIR_KEY = `walker-levels shadow-locations ${PKHEX_WALKER_FILE} ${PKHEX_TABLE_DIR}/personal_* ${PKHEX_TABLE_DIR}/personal_za ${PKHEX_ARCEUS_BAG_FILE} ${PKHEX_ARCEUS_PP_FILE} ${PKHEX_GANBARU_FILE} ${Object.values(PKHEX_SHADOW_FILES).join(' ')}`;
export const PKHEX_FILES: readonly string[] = [...PKHEX_GAMES.map(pkhexTableFile), pkhexTableFile('za'), PKHEX_ARCEUS_PP_FILE, PKHEX_ARCEUS_BAG_FILE, PKHEX_GANBARU_FILE, ...Object.values(PKHEX_SHADOW_FILES), PKHEX_WALKER_FILE, PKHEX_LICENSE_FILE];

/** The fields a table can hold, as the extract names them. `ev` is the packed effort word, six 2-bit counts from the low bit: HP, Attack, Defense, Speed, Special Attack, Special Defense. */
export const PKHEX_FIELDS = [
  'hp', 'atk', 'def', 'spa', 'spd', 'spe', 'type1', 'type2', 'catchRate', 'baseExp', 'ev', 'gender', 'hatchCycles', 'friendship', 'growth',
  'egg1', 'egg2', 'ability1', 'ability2', 'abilityH', 'formCount', 'formIndex', 'height', 'weight', 'present', 'alphaMove',
] as const;
export type PkhexField = (typeof PKHEX_FIELDS)[number];

/** `[offset, width]`: a byte or a little-endian 16-bit word. A nibble field names the byte and `high` the nibble. */
type Read = readonly [offset: number, width: 1 | 2] | readonly [offset: number, width: 1, nibble: 'low' | 'high'];

interface Layout {
  /** Bytes per row. */
  size: number;
  /** Highest national number with its own row. Rows after it hold formes. */
  species: number;
  fields: Partial<Record<PkhexField, Read>>;
}

const STATS_AT_0: Partial<Record<PkhexField, Read>> = { hp: [0, 1], atk: [1, 1], def: [2, 1], spe: [3, 1], spa: [4, 1], spd: [5, 1], type1: [6, 1], type2: [7, 1], catchRate: [8, 1] };
const GEN3: Partial<Record<PkhexField, Read>> = {
  ...STATS_AT_0, baseExp: [9, 1], ev: [0xa, 2], gender: [0x10, 1], hatchCycles: [0x11, 1], friendship: [0x12, 1], growth: [0x13, 1], egg1: [0x14, 1], egg2: [0x15, 1], ability1: [0x16, 1], ability2: [0x17, 1],
};
const GEN5_ON: Partial<Record<PkhexField, Read>> = {
  ...STATS_AT_0, ev: [0xa, 2], gender: [0x12, 1], hatchCycles: [0x13, 1], friendship: [0x14, 1], growth: [0x15, 1], egg1: [0x16, 1], egg2: [0x17, 1],
  formIndex: [0x1c, 2], formCount: [0x20, 1], baseExp: [0x22, 2], height: [0x24, 2], weight: [0x26, 2],
};
/** The Generation 5 tables store height in decimetres, which rounds it, so it is not read there. */
const { height: _decimetres, ...GEN5_NO_HEIGHT } = GEN5_ON;
const GEN5_ABILITIES: Partial<Record<PkhexField, Read>> = { ability1: [0x18, 1], ability2: [0x19, 1], abilityH: [0x1a, 1] };
const GEN8_ABILITIES: Partial<Record<PkhexField, Read>> = { ability1: [0x18, 2], ability2: [0x1a, 2], abilityH: [0x1c, 2], formIndex: [0x1e, 2] };

/** Binary layouts, read from `PersonalInfo*.cs` of the pinned commit. The code is not copied: only the offsets are. */
const LAYOUTS: Readonly<Record<PkhexGame | 'za', Layout>> = {
  za: { size: 0x50, species: 1025, fields: { formIndex: [0x18, 2], formCount: [0x1a, 1], present: [0x1c, 1], baseExp: [0x4c, 2], alphaMove: [0x4e, 2] } },
  rb: { size: 0x1c, species: 151, fields: { hp: [1, 1], atk: [2, 1], def: [3, 1], spe: [4, 1], spa: [5, 1], type1: [6, 1], type2: [7, 1], catchRate: [8, 1], baseExp: [9, 1], growth: [0x13, 1] } },
  y: { size: 0x1c, species: 151, fields: { hp: [1, 1], atk: [2, 1], def: [3, 1], spe: [4, 1], spa: [5, 1], type1: [6, 1], type2: [7, 1], catchRate: [8, 1], baseExp: [9, 1], growth: [0x13, 1] } },
  gs: { size: 0x20, species: 251, fields: { hp: [1, 1], atk: [2, 1], def: [3, 1], spe: [4, 1], spa: [5, 1], spd: [6, 1], type1: [7, 1], type2: [8, 1], catchRate: [9, 1], baseExp: [10, 1], gender: [0xd, 1], hatchCycles: [0xf, 1], growth: [0x16, 1], egg1: [0x17, 1, 'low'], egg2: [0x17, 1, 'high'] } },
  c: { size: 0x20, species: 251, fields: { hp: [1, 1], atk: [2, 1], def: [3, 1], spe: [4, 1], spa: [5, 1], spd: [6, 1], type1: [7, 1], type2: [8, 1], catchRate: [9, 1], baseExp: [10, 1], gender: [0xd, 1], hatchCycles: [0xf, 1], growth: [0x16, 1], egg1: [0x17, 1, 'low'], egg2: [0x17, 1, 'high'] } },
  rs: { size: 0x1c, species: 386, fields: GEN3 },
  e: { size: 0x1c, species: 386, fields: GEN3 },
  fr: { size: 0x1c, species: 386, fields: GEN3 },
  lg: { size: 0x1c, species: 386, fields: GEN3 },
  dp: { size: 0x2c, species: 493, fields: { ...GEN3, formCount: [0x29, 1], formIndex: [0x2a, 2] } },
  pt: { size: 0x2c, species: 493, fields: { ...GEN3, formCount: [0x29, 1], formIndex: [0x2a, 2] } },
  hgss: { size: 0x2c, species: 493, fields: { ...GEN3, formCount: [0x29, 1], formIndex: [0x2a, 2] } },
  bw: { size: 0x3c, species: 649, fields: { ...GEN5_NO_HEIGHT, ...GEN5_ABILITIES } },
  b2w2: { size: 0x4c, species: 649, fields: { ...GEN5_NO_HEIGHT, ...GEN5_ABILITIES } },
  xy: { size: 0x40, species: 721, fields: { ...GEN5_ON, ...GEN5_ABILITIES } },
  ao: { size: 0x50, species: 721, fields: { ...GEN5_ON, ...GEN5_ABILITIES } },
  sm: { size: 0x54, species: 802, fields: { ...GEN5_ON, ...GEN5_ABILITIES } },
  uu: { size: 0x54, species: 807, fields: { ...GEN5_ON, ...GEN5_ABILITIES } },
  gg: { size: 0x54, species: 809, fields: { ...GEN5_ON, ...GEN5_ABILITIES } },
  swsh: { size: 0xb0, species: 898, fields: { ...GEN5_ON, ...GEN8_ABILITIES } },
  bdsp: { size: 0x44, species: 493, fields: { ...GEN5_ON, ...GEN8_ABILITIES } },
  la: { size: 0xb0, species: 905, fields: { ...GEN5_ON, ...GEN8_ABILITIES } },
  sv: { size: 0x50, species: 1025, fields: {
    ...STATS_AT_0, ev: [0xa, 2], gender: [0xc, 1], hatchCycles: [0xd, 1], friendship: [0xe, 1], growth: [0xf, 1], egg1: [0x10, 1], egg2: [0x11, 1],
    ability1: [0x12, 2], ability2: [0x14, 2], abilityH: [0x16, 2], formIndex: [0x18, 2], formCount: [0x1a, 1], height: [0x20, 2], weight: [0x22, 2], baseExp: [0x4c, 2],
  } },
};

/** The ranges a value must lie in, or the extract fails. */
const RANGES: Readonly<Partial<Record<PkhexField, readonly [number, number]>>> = {
  type1: [0, 27], type2: [0, 27], growth: [0, 5], egg1: [0, 15], egg2: [0, 15], ev: [0, 0xffff], ability1: [0, 1023], ability2: [0, 1023], abilityH: [0, 1023],
  formCount: [0, 255],
};

/** One game's table, decoded. `rows[n]` holds the fields named in `fields`, and the row of national number `n` is `rows[n]`. */
export interface PkhexTable {
  /** Highest national number with its own row. */
  species: number;
  fields: PkhexField[];
  rows: number[][];
}

/** The effort level numbers of PKHeX's `IGanbaru.cs` (Legends: Arceus). */
export interface PkhexGanbaru {
  /** The stat multiplier of each effort level, from level 0. */
  multiplier: number[];
  /** The starting effort level of an IV: the lowest IV of each band and its level, from the highest band down, with the last band's IV 0. */
  bias: { minIv: number; level: number }[];
  /** The highest effort level. */
  trueMax: number;
}

/** One Shadow Pokémon of PKHeX's lists. `moves` are the four move numbers it has once purified. An e-Reader entry gives no heart gauge. */
export interface PkhexShadow {
  game: 'colosseum' | 'xd';
  species: number;
  level: number;
  heartGauge: number;
  moves: number[];
  /** PKHeX's location number of the game, absent where the entry names none. */
  location?: number;
  eReader: boolean;
}

/** One Pokéwalker slot: the national number and the move numbers it arrives with. */
export interface PkhexWalkerSlot {
  species: number;
  level: number;
  /** 0 is male, 1 female, 2 none. */
  gender: number;
  moves: number[];
}

/** Reads the 12-byte slots of the Pokéwalker file: species, level, gender, four moves. */
export function decodeWalker(bytes: Uint8Array): PkhexWalkerSlot[] {
  const size = 12;
  if (bytes.length === 0 || bytes.length % size !== 0) fail(PKHEX_WALKER_FILE, `is ${bytes.length} bytes, which is not a whole number of ${size}-byte slots`);
  const word = (at: number) => bytes[at]! | (bytes[at + 1]! << 8);
  return Array.from({ length: bytes.length / size }, (_, i) => {
    const at = i * size;
    const species = word(at);
    const moves = [4, 6, 8, 10].map(o => word(at + o)).filter(m => m !== 0);
    if (species < 1 || species > 493 || moves.length === 0) fail(PKHEX_WALKER_FILE, `slot ${i} holds species ${species} with ${moves.length} moves`);
    const [level, gender] = [bytes[at + 2]!, bytes[at + 3]!];
    if (level < 1 || level > 100 || gender > 2) fail(PKHEX_WALKER_FILE, `slot ${i} has level ${level} and gender ${gender}`);
    return { species, level, gender, moves };
  });
}

/** The compact extract of the tables that the cache holds and the build reads. Numbers only. */
export interface PkhexData {
  repo: string;
  commit: string;
  /** SHA-256 of each file read, with the licence file. */
  files: Record<string, string>;
  games: Record<PkhexGame, PkhexTable>;
  /** The Legends: Z-A table, with its form pointers, presence flag, base experience and alpha move only. */
  za: PkhexTable;
  /** The Pokéwalker slots in course order. */
  walker: PkhexWalkerSlot[];
  /** Base PP of each Legends: Arceus move, indexed by move number (index 0 is no move). */
  arceusMovePp: number[];
  /** The item numbers on the Legends: Arceus bag lists, ascending, each once. */
  arceusBag: number[];
  /** The effort level numbers of Legends: Arceus. */
  ganbaru: PkhexGanbaru;
  /** The Shadow Pokémon of Colosseum and XD, one row per distinct entry: the lists repeat one for each location. */
  shadow: PkhexShadow[];
}

export interface PkhexDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract of the pinned commit. */
  fetchPkhex?: () => Promise<PkhexData>;
}

const fail = (where: string, why: string): never => { throw new Error(`PKHeX ${where}: ${why}`); };

function readField(bytes: Uint8Array, base: number, [offset, width, nibble]: Read): number {
  const at = base + offset;
  if (width === 2) return bytes[at]! | (bytes[at + 1]! << 8);
  const value = bytes[at]!;
  return nibble === 'low' ? value & 0xf : nibble === 'high' ? value >> 4 : value;
}

/** Decodes one personal table. A length that is not a whole number of rows, or a value outside its range, fails with the game and row. */
export function decodePersonal(game: PkhexGame | 'za', bytes: Uint8Array): PkhexTable {
  const { size, species, fields } = LAYOUTS[game];
  if (bytes.length % size !== 0) fail(game, `is ${bytes.length} bytes, which is not a whole number of ${size}-byte rows`);
  const count = bytes.length / size;
  if (count <= species) fail(game, `has ${count} rows, fewer than its ${species} species`);
  const names = PKHEX_FIELDS.filter(name => fields[name] !== undefined);
  const rows: number[][] = [];
  for (let i = 0; i < count; i++) rows.push(names.map(name => readField(bytes, i * size, fields[name]!)));
  const table: PkhexTable = { species, fields: [...names], rows };
  const at = (name: PkhexField) => table.fields.indexOf(name);
  const index = at('formIndex');
  const forms = at('formCount');
  const used = new Set<number>();
  for (let i = 1; i <= species; i++) {
    used.add(i);
    if (index < 0 || forms < 0) continue;
    const [first, extra] = [rows[i]![index]!, rows[i]![forms]!];
    if (extra > 1 && first !== 0) {
      if (first + extra - 1 > count) fail(`${game} row ${i}`, `lists ${extra} formes from row ${first}, and the table has ${count} rows`);
      for (let k = 0; k < extra - 1; k++) used.add(first + k);
    }
  }
  // Rows the table does not point at hold padding, so only the rows in use are held to a range.
  for (const i of used) {
    names.forEach((name, j) => {
      const range = RANGES[name];
      if (range && (rows[i]![j]! < range[0] || rows[i]![j]! > range[1])) fail(`${game} row ${i}`, `${name} is ${rows[i]![j]}, outside ${range[0]} to ${range[1]}`);
    });
  }
  return table;
}

/** Reads the numbers of `MoveInfo8a.PP`. A table of another length, or a value that is not a PP, fails. */
export function decodeArceusPp(bytes: Uint8Array): number[] {
  const body = /\bPP\s*=>\s*\[([^\]]*)\]/.exec(new TextDecoder().decode(bytes))?.[1];
  if (body === undefined) return fail(PKHEX_ARCEUS_PP_FILE, 'holds no PP table');
  const values = body.split(',').map(v => v.trim()).filter(v => v !== '').map(v => (/^\d{1,3}$/.test(v) ? Number(v) : fail(PKHEX_ARCEUS_PP_FILE, `PP entry ${JSON.stringify(v)} is not a number`)));
  if (values.length < 800 || values.length > 1200) fail(PKHEX_ARCEUS_PP_FILE, `holds ${values.length} PP entries, not about 850`);
  if (values[0] !== 0) fail(PKHEX_ARCEUS_PP_FILE, 'index 0 is not 0');
  for (const [i, v] of values.entries()) if (v > 64) fail(PKHEX_ARCEUS_PP_FILE, `PP of move ${i} is ${v}, above 64`);
  return values;
}

/** Reads the numbers of the three array literals of `ItemStorage8LA.cs`. A missing list or an entry that is not a number fails. */
export function decodeArceusBag(bytes: Uint8Array): number[] {
  const text = new TextDecoder().decode(bytes);
  const numbers = ['General', 'Recipe', 'Key'].flatMap(list => {
    const body = new RegExp(`\\b${list}\\s*=>\\s*\\[([^\\]]*)\\]`).exec(text)?.[1];
    if (body === undefined) return fail(PKHEX_ARCEUS_BAG_FILE, `holds no ${list} list`);
    return body.split(',').map(v => v.trim()).filter(v => v !== '').map(v => (/^\d{1,4}$/.test(v) ? Number(v) : fail(PKHEX_ARCEUS_BAG_FILE, `${list} entry ${JSON.stringify(v)} is not a number`)));
  });
  return [...new Set(numbers)].sort((a, b) => a - b);
}

/**
 * Reads the numbers of `IGanbaru.cs`: `TrueMax`, the `GanbaruMultiplier` array and the arms of `GetBias` (`>= iv => level`, then `_ => level` for IV 0). A shape this does not
 * understand, a multiplier table that is not one entry per level from 0 to `TrueMax`, or bands that do not run down to IV 0 fails.
 */
export function decodeGanbaru(bytes: Uint8Array): PkhexGanbaru {
  const text = new TextDecoder().decode(bytes);
  const where = PKHEX_GANBARU_FILE;
  const max = /\bTrueMax\s*=\s*(\d+)\s*;/.exec(text)?.[1];
  if (max === undefined) return fail(where, 'holds no TrueMax');
  const table = /\bGanbaruMultiplier\s*=>\s*\[([^\]]*)\]/.exec(text)?.[1];
  if (table === undefined) return fail(where, 'holds no GanbaruMultiplier table');
  const multiplier = table.split(',').map(v => v.trim()).filter(v => v !== '').map(v => (/^\d{1,3}$/.test(v) ? Number(v) : fail(where, `multiplier entry ${JSON.stringify(v)} is not a number`)));
  const trueMax = Number(max);
  if (multiplier.length !== trueMax + 1) fail(where, `holds ${multiplier.length} multipliers for a TrueMax of ${trueMax}`);
  const body = /\bGetBias\(int iv\)\s*=>\s*iv switch\s*\{([^}]*)\}/.exec(text)?.[1];
  if (body === undefined) return fail(where, 'holds no GetBias');
  const bias: { minIv: number; level: number }[] = [];
  let last: number | undefined;
  for (const arm of body.split(',').map(a => a.trim()).filter(a => a !== '')) {
    const m = /^(?:>=\s*(\d+)|(_))\s*=>\s*(\d+)$/.exec(arm);
    if (!m) return fail(where, `GetBias arm ${JSON.stringify(arm)} is not understood`);
    if (last === 0) fail(where, 'GetBias has an arm after its catch-all');
    const minIv = m[2] ? 0 : Number(m[1]);
    if (last !== undefined && minIv >= last) fail(where, 'GetBias arms do not fall');
    bias.push({ minIv, level: Number(m[3]) });
    last = minIv;
  }
  if (last !== 0) fail(where, 'GetBias has no catch-all arm for IV 0');
  return { multiplier, bias, trueMax };
}

/** Reads the `new(index, heartGauge, team) { Species, Level, Moves }` entries. Entries after `EReader =` are the Japanese e-Reader ones. */
export function decodeShadow(game: PkhexShadow['game'], bytes: Uint8Array): PkhexShadow[] {
  const file = PKHEX_SHADOW_FILES[game];
  const source = new TextDecoder().decode(bytes);
  const start = source.indexOf(' Shadow =');
  if (start < 0) fail(file, 'has no Shadow list');
  const eReaderAt = source.indexOf(' EReader =');
  const entry = /new\(\d+, (\d+), [^)]*\)\s*\{ Species = (\d+), Level = (\d+), Moves = new\((\d+),(\d+),(\d+),(\d+)\)(?:, Location = (\d+))?/g;
  const rows = [...source.slice(start).matchAll(entry)].map(m => {
    const [heartGauge, species, level, ...moves] = m.slice(1, 8).map(Number);
    return { game, species: species!, level: level!, heartGauge: heartGauge!, moves, ...(m[8] === undefined ? {} : { location: Number(m[8]) }), eReader: eReaderAt >= 0 && start + m.index > eReaderAt };
  });
  if (rows.length < 40) fail(file, `holds ${rows.length} Shadow entries`);
  return [...new Map(rows.map(row => [JSON.stringify(row), row])).values()];
}

/** Reads the tables into the extract. */
export function extractPkhex(files: Readonly<Record<string, Uint8Array>>, commit: string): PkhexData {
  for (const file of PKHEX_FILES) if (files[file] === undefined) fail(file, 'is missing');
  return {
    repo: PKHEX_REPO_URL,
    commit,
    files: Object.fromEntries(PKHEX_FILES.map(file => [file, sha256(Buffer.from(files[file]!))])),
    games: Object.fromEntries(PKHEX_GAMES.map(game => [game, decodePersonal(game, files[pkhexTableFile(game)]!)])) as Record<PkhexGame, PkhexTable>,
    za: decodePersonal('za', files[pkhexTableFile('za')]!),
    walker: decodeWalker(files[PKHEX_WALKER_FILE]!),
    arceusMovePp: decodeArceusPp(files[PKHEX_ARCEUS_PP_FILE]!),
    arceusBag: decodeArceusBag(files[PKHEX_ARCEUS_BAG_FILE]!),
    ganbaru: decodeGanbaru(files[PKHEX_GANBARU_FILE]!),
    shadow: (['colosseum', 'xd'] as const).flatMap(game => decodeShadow(game, files[PKHEX_SHADOW_FILES[game]]!)),
  };
}

/** Blobless, depth-1 fetch of the pinned commit, then `git show` of each file read. */
export async function clonePkhex(): Promise<PkhexData> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-pkhex-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', PKHEX_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', PKHEX_COMMIT);
    const files: Record<string, Uint8Array> = {};
    for (const file of PKHEX_FILES) files[file] = await git('show', `${PKHEX_COMMIT}:${file}`);
    return extractPkhex(files, PKHEX_COMMIT);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchPkhexSource(deps: PkhexDeps): Promise<{ value: PkhexData; fetchedAt: string }> {
  const entry = await deps.cache.get('pkhex', 'extract', `git show ${PKHEX_REPO_URL} ${PKHEX_COMMIT} ${PKHEX_DIR_KEY}`, null, async () =>
    JSON.stringify(await (deps.fetchPkhex ?? clonePkhex)()),
  );
  const value = JSON.parse(entry.body) as PkhexData;
  return { value, fetchedAt: entry.fetchedAt };
}

export const pkhexAdapter = sourceAdapter({
  refresh: 'pkhex',
  seed: 'rawPkhex',
  fixture: 'pkhex',
  fetch: cache => fetchPkhexSource({ cache }),
  check(value: PkhexData) {
    if (value.commit !== PKHEX_COMMIT) throw new Error(`PKHeX cache holds commit ${value.commit}, expected ${PKHEX_COMMIT}`);
    if (value.files[PKHEX_LICENSE_FILE] !== PKHEX_LICENSE_SHA256) throw new Error(`PKHeX LICENSE hash is ${value.files[PKHEX_LICENSE_FILE]}, expected ${PKHEX_LICENSE_SHA256}`);
    for (const game of PKHEX_GAMES) if (!value.games?.[game]?.rows.length) throw new Error(`PKHeX cache holds no ${game} table`);
    if (!value.za?.rows.length) throw new Error('PKHeX cache holds no za table');
    if (!value.walker?.length) throw new Error('PKHeX cache holds no Pokéwalker slots');
    if (!(value.arceusMovePp?.length > 800)) throw new Error('PKHeX cache holds no Legends: Arceus PP table');
    if (!value.arceusBag?.length) throw new Error('PKHeX cache holds no Legends: Arceus bag list');
    if (!(value.ganbaru?.multiplier?.length > 0)) throw new Error('PKHeX cache holds no Legends: Arceus effort level numbers');
    if (!value.shadow?.length) throw new Error('PKHeX cache holds no Shadow Pokémon entries');
  },
  record: (fetched: Fetched<PkhexData>) => licensedRecord(fetched, 'GPL-3.0-or-later', PKHEX_LICENSE_FILE),
});
