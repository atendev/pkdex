import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { Stat } from '../../src/records';
import { licensedRecord, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { PKHEX_COMMIT, PKHEX_LICENSE_FILE, PKHEX_LICENSE_SHA256, PKHEX_REPO_URL } from './pkhexSource';

const execFileAsync = promisify(execFile);

const MGDB = 'PKHeX.Core/Resources/legality/mgdb';
const GEN3 = 'PKHeX.Core/Legality/Encounters';

/**
 * Every file that lists gift Pokemon, in generation order. The `full` files of Generations 6 and 7 hold other cards than the short ones:
 * PKHeX concatenates the two, so both are read. A card both hold gives the same row, which the build counts once.
 */
export const PKHEX_EVENT_SOURCES = {
  event1: { file: `${MGDB}/event1.pkl`, generation: 1 },
  event2: { file: `${MGDB}/event2.pkl`, generation: 2 },
  wc3: { file: `${GEN3}/Data/Gen3/EncountersWC3.cs`, generation: 3 },
  pcny: { file: 'PKHeX.Core/Resources/legality/wild/Gen3/encounter_pcny.pkl', generation: 3 },
  pcjp: { file: `${GEN3}/Templates/Gen3/Gifts/Distribution3JPN.cs`, generation: 3 },
  wc4: { file: `${MGDB}/wc4.pkl`, generation: 4 },
  pgf: { file: `${MGDB}/pgf.pkl`, generation: 5 },
  wc6: { file: `${MGDB}/wc6.pkl`, generation: 6 },
  wc6full: { file: `${MGDB}/wc6full.pkl`, generation: 6 },
  wc7: { file: `${MGDB}/wc7.pkl`, generation: 7 },
  wc7full: { file: `${MGDB}/wc7full.pkl`, generation: 7 },
  wb7full: { file: `${MGDB}/wb7full.pkl`, generation: 7 },
  wc8: { file: `${MGDB}/wc8.pkl`, generation: 8 },
  wb8: { file: `${MGDB}/wb8.pkl`, generation: 8, versionGroup: 'brilliant-diamond-shining-pearl' },
  wa8: { file: `${MGDB}/wa8.pkl`, generation: 8, versionGroup: 'legends-arceus' },
  wc9: { file: `${MGDB}/wc9.pkl`, generation: 9 },
  wa9: { file: `${MGDB}/wa9.pkl`, generation: 9, versionGroup: 'legends-za' },
} as const satisfies Record<string, { file: string; generation: number; versionGroup?: string }>;
export type PkhexEventSource = keyof typeof PKHEX_EVENT_SOURCES;
export const PKHEX_EVENT_SOURCE_NAMES = Object.keys(PKHEX_EVENT_SOURCES) as PkhexEventSource[];

/** Holds the level of the Japanese Pokemon Center gifts. */
export const PKHEX_PCJP_GIFT_FILE = `${GEN3}/Templates/Gen3/Gifts/EncounterGift3JPN.cs`;
/** Generation 9 cards store the game's own species numbers, which this table turns into national numbers. */
export const PKHEX_SPECIES_CONVERTER_FILE = 'PKHeX.Core/PKM/Util/Conversion/SpeciesConverter.cs';
export const PKHEX_EVENT_FILES: readonly string[] = [...Object.values(PKHEX_EVENT_SOURCES).map(s => s.file), PKHEX_PCJP_GIFT_FILE, PKHEX_SPECIES_CONVERTER_FILE, PKHEX_LICENSE_FILE];
const PKHEX_EVENT_KEY = 'mgdb/*.pkl + Gen3 event tables';

/** One gift Pokemon of one card. Numbers and flags only. */
export interface PkhexEventRow {
  /** National number. */
  species: number;
  form: number;
  level: number;
  /** Move numbers, without empty slots. Empty where the file sets none. */
  moves: number[];
  shiny?: 'always' | 'possible';
  /** `0` male, `1` female. Absent when not fixed or genderless. */
  gender?: 0 | 1;
  /** Nature number, 0 to 24. */
  nature?: number;
  /** `0` first ability, `1` second, `2` hidden, `4` any of the three. Absent for either of the first two, and where the gift sets none. */
  ability?: 0 | 1 | 2 | 4;
  ivs?: Partial<Record<Stat, number>>;
  perfectIvs?: number;
  /** PKHeX ball number. */
  ball?: number;
}

export interface PkhexEventTable {
  /** Entries in the file, gifts of items included. */
  cards: number;
  rows: PkhexEventRow[];
}

/** The compact extract that the cache holds and the build reads. Numbers only. */
export interface PkhexEventData {
  repo: string;
  commit: string;
  /** SHA-256 of each file read, with the licence file. */
  files: Record<string, string>;
  sources: Record<PkhexEventSource, PkhexEventTable>;
}

export interface PkhexEventDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract of the pinned commit. */
  fetchPkhexEvent?: () => Promise<PkhexEventData>;
}

const fail = (where: string, why: string): never => { throw new Error(`PKHeX event ${where}: ${why}`); };

const u16 = (d: Uint8Array, at: number) => d[at]! | (d[at + 1]! << 8);
const u32 = (d: Uint8Array, at: number) => (u16(d, at) | (u16(d, at + 2) << 16)) >>> 0;
const movesAt = (d: Uint8Array, at: number) => [0, 2, 4, 6].map(i => u16(d, at + i)).filter(m => m !== 0);

function records(where: string, bytes: Uint8Array, size: number): Uint8Array[] {
  if (bytes.length === 0 || bytes.length % size !== 0) return fail(where, `is ${bytes.length} bytes, not a whole number of ${size}-byte records`);
  return Array.from({ length: bytes.length / size }, (_, i) => bytes.subarray(i * size, (i + 1) * size));
}

function checked(where: string, row: PkhexEventRow, highest: number): PkhexEventRow {
  if (row.species < 1 || row.species > highest) fail(where, `names species ${row.species}, outside 1 to ${highest}`);
  if (row.level < 1 || row.level > 100) fail(where, `has level ${row.level}`);
  if (row.ball !== undefined && (row.ball < 1 || row.ball > 37)) fail(where, `has ball ${row.ball}`);
  return row;
}

/** Generation 1 event table: species, level, four move bytes, language, distribution. */
export function decodeEvent1(bytes: Uint8Array): PkhexEventTable {
  const rows = records('event1', bytes, 8).map((d, i) => {
    if (d[6]! > 2 || d[7]! > 4) fail(`event1 record ${i}`, `has language ${d[6]} and distribution ${d[7]}`);
    return checked(`event1 record ${i}`, { species: d[0]!, form: 0, level: d[1]!, moves: [...d.subarray(2, 6)].filter(m => m !== 0) }, 151);
  });
  return { cards: rows.length, rows };
}

/** Generation 2 event table: species, level, four move bytes, location, current level, shiny, egg, language, distribution. */
export function decodeEvent2(bytes: Uint8Array): PkhexEventTable {
  const rows = records('event2', bytes, 12).map((d, i) => {
    const where = `event2 record ${i}`;
    if (d[8]! > 1 || d[9]! > 1 || d[10]! > 3 || d[11]! > 4) fail(where, `has flags ${[...d.subarray(8, 12)].join(', ')}`);
    return checked(where, { species: d[0]!, form: 0, level: d[7] || d[1]!, moves: [...d.subarray(2, 6)].filter(m => m !== 0), shiny: d[8] === 1 ? 'always' : 'possible' }, 251);
  });
  return { cards: rows.length, rows };
}

/** New York Pokemon Center table: species, level, distribution, four moves. Never shiny. */
export function decodePcny(bytes: Uint8Array): PkhexEventTable {
  const rows = records('pcny', bytes, 12).map((d, i) => {
    if (d[3]! > 11) fail(`pcny record ${i}`, `has distribution ${d[3]}`);
    return checked(`pcny record ${i}`, { species: u16(d, 0), form: 0, level: d[2]!, moves: movesAt(d, 4), ball: 4 }, 386);
  });
  return { cards: rows.length, rows };
}

/** C# source with comments removed and every string emptied, so that no name is ever read. */
const bare = (text: string): string => text.replace(/"(?:[^"\\\n]|\\.)*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, m => (m.startsWith('"') ? '""' : ''));

const WC3_ARRAYS = ['Common', 'Japan', 'International', 'Eggs'] as const;
const WC3_VERSIONS = new Set(['R', 'S', 'RS', 'FRLG', 'Gen3', 'EFL']);
const WC3_METHODS = new Set(['BACD_M', 'BACD_R', 'BACD_R_A', 'BACD_RBCD', 'BACD_TA', 'BACD_TS', 'BACD_U', 'BACD_U_AX', 'Channel', 'Method_2']);
/** Properties whose values are never read: trainer identity, correlation and ribbons. */
const WC3_IGNORED = new Set(['ID32', 'TID16', 'OriginalTrainerName', 'OriginalTrainerGender', 'Language', 'FatefulEncounter', 'RibbonNational']);

function wc3Row(where: string, args: string, props: string): PkhexEventRow {
  const a = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\w+)\s*(?:,\s*(?:true|false)\s*(?:,\s*(?:met:\s*)?\d+\s*)?)?$/.exec(args);
  if (!a) return fail(where, `has the constructor (${args.trim()})`);
  if (!WC3_VERSIONS.has(a[3]!)) fail(where, `has the version ${a[3]}`);
  let moves: number[] | undefined;
  let shiny: string | undefined;
  const rest = props.replace(/(\w+)\s*=\s*(new\s*\([^()]*\)|\(int\)\w+|[\w"]+)\s*(?:,|$)/g, (_, key: string, value: string) => {
    if (key === 'Moves') {
      const list = /^new\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(value);
      if (!list) fail(where, `has moves ${value}`);
      moves = list!.slice(1).map(Number).filter(m => m !== 0);
    } else if (key === 'Shiny') {
      if (value !== 'Never' && value !== 'Always' && value !== 'Random') fail(where, `has Shiny ${value}`);
      shiny = value;
    } else if (key === 'Method') {
      if (!WC3_METHODS.has(value)) fail(where, `has the method ${value}`);
    } else if (!WC3_IGNORED.has(key)) fail(where, `has the property ${key}`);
    return '';
  });
  if (rest.trim() !== '') fail(where, 'holds properties this decoder cannot read');
  if (!moves) return fail(where, 'has no moves');
  // An entry without `Shiny` takes the enum's first value, `Random`.
  return checked(where, {
    species: Number(a[1]), form: 0, level: Number(a[2]), moves, ball: 4,
    ...(shiny === 'Always' ? { shiny: 'always' as const } : shiny === 'Never' ? {} : { shiny: 'possible' as const }),
  }, 386);
}

/** The Generation 3 event table of `EncountersWC3.cs`. Every `EncounterGift3` array must be one of the four known ones. */
export function decodeWc3(text: string): PkhexEventTable {
  const source = bare(text);
  const declared = [...source.matchAll(/EncounterGift3\[\]\s+(\w+)\s*=/g)].map(m => m[1]!);
  const expected = [...WC3_ARRAYS, 'Encounter_WC3'];
  if (declared.join() !== expected.join()) fail('wc3', `declares the arrays ${declared.join(', ')}, expected ${expected.join(', ')}`);
  const rows: PkhexEventRow[] = [];
  for (const name of WC3_ARRAYS) {
    const body = new RegExp(`EncounterGift3\\[\\]\\s+${name}\\s*=\\s*\\[([\\s\\S]*?)\\];`).exec(source)?.[1];
    if (body === undefined) fail('wc3', `has no array ${name}`);
    const rest = body!.replace(/new\s*\(([^()]*)\)\s*\{((?:[^{}])*)\}\s*,?/g, (_, args: string, props: string) => {
      rows.push(wc3Row(`wc3 ${name} entry ${rows.length}`, args, props));
      return '';
    });
    if (rest.trim() !== '') fail('wc3', `array ${name} holds an entry this decoder cannot read`);
  }
  return { cards: rows.length, rows };
}

/** The Japanese Pokemon Center gifts: species lists and one level. The files set no moves: the game gives the level-up moves. */
export function decodePcjp(distribution: string, gift: string): PkhexEventTable {
  const level = /const\s+byte\s+Level\s*=\s*(\d+)\s*;/.exec(bare(gift));
  if (!level) fail('pcjp', 'has no gift level');
  const source = bare(distribution);
  const lists = new Map([...source.matchAll(/ReadOnlySpan<ushort>\s+(Distro\d+)\s*=>\s*\[([\d\s,]+)\]\s*;/g)].map(m => [m[1]!, m[2]!.split(',').map(n => Number(n.trim()))]));
  const added = [...source.matchAll(/AddDistro\(arr,\s*ref i,\s*(Distro\d+),\s*\w+\)\s*;/g)].map(m => m[1]!);
  if (added.length === 0 || added.join() !== [...lists.keys()].join()) fail('pcjp', `adds ${added.join(', ')} of the lists ${[...lists.keys()].join(', ')}`);
  const rows = added.flatMap(name => lists.get(name)!.map(species => checked(`pcjp ${name}`, { species, form: 0, level: Number(level![1]), moves: [], ball: 4 }, 386)));
  return { cards: rows.length, rows };
}

/** `Table9InternalToNational` of `SpeciesConverter.cs`: the offsets from the game's species numbers, from 917 on. */
export function decodeSpeciesTable(text: string): number[] {
  const body = /Table9InternalToNational\s*=>\s*\[([-\d\s,]+)\]\s*;/.exec(bare(text))?.[1];
  if (body === undefined) return fail('species converter', 'has no Table9InternalToNational');
  return body.split(',').map(s => s.trim()).filter(s => s !== '').map(Number);
}

const FIRST_UNALIGNED_9 = 917;

const IV_ORDER: readonly Stat[] = ['hp', 'atk', 'def', 'spe', 'spa', 'spd'];

/** Card IV bytes: 0 to 31 is fixed, `0xFF` random, `0xFC` to `0xFE` asks for 1 to 3 perfect IVs. */
function ivsAt(where: string, d: Uint8Array, at: number): Pick<PkhexEventRow, 'ivs' | 'perfectIvs'> {
  const ivs: Partial<Record<Stat, number>> = {};
  let perfectIvs: number | undefined;
  IV_ORDER.forEach((stat, i) => {
    const value = d[at + i]!;
    if (value <= 31) ivs[stat] = value;
    else if (value >= 0xfc && value <= 0xfe) perfectIvs = value - 0xfb;
    else if (value !== 0xff) fail(where, `has the IV byte ${value}`);
  });
  return { ...(Object.keys(ivs).length ? { ivs } : {}), ...(perfectIvs ? { perfectIvs } : {}) };
}

function genderOf(where: string, value: number, none: readonly number[]): Pick<PkhexEventRow, 'gender'> {
  if (value === 0 || value === 1) return { gender: value };
  if (!none.includes(value)) fail(where, `has gender ${value}`);
  return {};
}

function natureOf(where: string, value: number): Pick<PkhexEventRow, 'nature'> {
  if (value < 25) return { nature: value };
  if (value !== 25 && value !== 0xff) fail(where, `has nature ${value}`);
  return {};
}

function abilityOf(where: string, value: number): Pick<PkhexEventRow, 'ability'> {
  if (value === 0 || value === 1 || value === 2 || value === 4) return { ability: value };
  if (value !== 3) fail(where, `has ability type ${value}`);
  return {};
}

const shinyRow = (shiny: 'always' | 'possible' | 'never'): Pick<PkhexEventRow, 'shiny'> => (shiny === 'never' ? {} : { shiny });

/** The shiny state of a card with a fixed PID. The trainer number is read only for this and is not kept. */
const fixedShiny = (pid: number, id32: number): 'always' | 'never' => ((((pid >>> 16) ^ pid ^ (id32 >>> 16) ^ id32) & 0xffff) < 16 ? 'always' : 'never');

/** Generation 5: 0xCC-byte cards, then one byte per card for the games and languages it is limited to. */
export function decodePgf(bytes: Uint8Array): PkhexEventTable {
  const size = 0xcc;
  const count = bytes.length / (size + 1);
  if (!Number.isInteger(count) || count === 0) fail('pgf', `is ${bytes.length} bytes, not a whole number of cards with their restriction bytes`);
  const rows: PkhexEventRow[] = [];
  for (let i = 0; i < count; i++) {
    const d = bytes.subarray(i * size, (i + 1) * size);
    const where = `pgf card ${i}`;
    const type = d[0xb3]!;
    if (type < 1 || type > 3) fail(where, `has card type ${type}`);
    if (type !== 1) continue;
    const pid = d[0x37]!;
    if (pid > 2) fail(where, `has shiny type ${pid}`);
    const egg = d[0x5c] === 1;
    rows.push(checked(where, {
      species: u16(d, 0x1a), form: d[0x1c]!, level: d[0x5b]!, moves: movesAt(d, 0x12),
      ...shinyRow(egg || pid === 1 ? 'possible' : pid === 2 ? 'always' : 'never'),
      ...genderOf(where, d[0x35]!, [2]), ...natureOf(where, d[0x34]!), ...abilityOf(where, d[0x36]!), ...ivsAt(where, d, 0x43),
      ball: d[0x0e]!,
    }, 649));
  }
  return { cards: count, rows };
}

/** The 0x108-byte card shared by Generations 6 and 7: `card` is the card itself, without the header of the `full` files. */
function card67(where: string, card: Uint8Array, game: { types: number; highest: number; random: boolean }): PkhexEventRow | undefined {
  const type = card[0x51]!;
  if (type >= game.types) fail(where, `has card type ${type}`);
  if (type !== 0) return undefined;
  const pidType = card[0xa3]!;
  if (pidType > 3) fail(where, `has shiny type ${pidType}`);
  const id32 = u32(card, 0x68);
  const shiny = game.random && card[0xd1] === 1 ? 'possible'
    : pidType === 1 ? 'possible'
      : pidType === 2 ? 'always'
        : pidType === 3 || (game.random && id32 === 0) ? 'never'
          : fixedShiny(u32(card, 0xd4), id32);
  return checked(where, {
    species: u16(card, 0x82), form: card[0x84]!, level: card[0xd0]!, moves: movesAt(card, 0x7a),
    ...shinyRow(shiny),
    ...genderOf(where, card[0xa1]!, [2, 3]), ...natureOf(where, card[0xa0]!), ...ivsAt(where, card, 0xaf),
    ...(card[0x76] ? { ball: card[0x76] } : {}),
  }, game.highest);
}

/** Cards of `size` bytes, the card proper starting at `at`. */
function cards67(source: PkhexEventSource, bytes: Uint8Array, size: number, at: number): PkhexEventTable {
  const letsGo = source === 'wb7full';
  const game = { types: source.startsWith('wc6') ? 2 : 4, highest: source.startsWith('wc6') ? 721 : 809, random: !letsGo };
  const all = records(source, bytes, size);
  const rows = all.flatMap((d, i) => {
    const where = `${source} card ${i}`;
    const card = d.subarray(at);
    const row = card67(where, card, game);
    if (!row) return [];
    // Let's Go has no abilities. Only a gift from HOME (card ID 9000 and up) stores a meaningful ability type.
    return [{ ...row, ...abilityOf(where, letsGo && u16(card, 0) < 9000 ? 3 : card[0xa2]!) }];
  });
  return { cards: all.length, rows };
}

interface Card8 {
  size: number;
  /** Offset of the card type byte, and the card types read. */
  type: number;
  types: readonly number[];
  ball: number;
  /** Ball of a card that names none. */
  defaultBall: number;
  moves: number;
  species: number;
  /** Followed by form, gender, level, egg, nature, ability type, shiny type. */
  highest: number;
  ivs: number;
  id32: number;
  pid: number;
}

/** `wa9` has a card of type 6, which the `GiftType` enum of `WA9.cs` does not name. PKHeX reads only type 1 as a Pokemon. */
const CARD8: Readonly<Record<'wc8' | 'wb8' | 'wa8' | 'wc9' | 'wa9', Card8>> = {
  wc8: { size: 0x2d0, type: 0x11, types: [0, 1, 2, 3, 4], ball: 0x22c, defaultBall: 4, moves: 0x230, species: 0x240, highest: 898, ivs: 0x26c, id32: 0x20, pid: 0x2c },
  wb8: { size: 0x2dc, type: 0x11, types: [0, 1, 2, 3, 4, 5, 6], ball: 0x274, defaultBall: 4, moves: 0x278, species: 0x288, highest: 493, ivs: 0x2b2, id32: 0x20, pid: 0x2c },
  wa8: { size: 0x2c8, type: 0x0f, types: [0, 1, 2, 3], ball: 0x224, defaultBall: 28, moves: 0x228, species: 0x238, highest: 905, ivs: 0x264, id32: 0x18, pid: 0x24 },
  wc9: { size: 0x2c8, type: 0x11, types: [0, 1, 2, 3, 4], ball: 0x224, defaultBall: 4, moves: 0x228, species: 0x238, highest: 1025, ivs: 0x268, id32: 0x18, pid: 0x24 },
  wa9: { size: 0x2c8, type: 0x11, types: [0, 1, 2, 3, 4, 6], ball: 0x25c, defaultBall: 4, moves: 0x260, species: 0x270, highest: 1025, ivs: 0x29a, id32: 0x18, pid: 0x24 },
};

/** Sword and Shield onwards. `table9` turns the species numbers of `wc9` and `wa9` into national numbers. */
export function decodeCard8(source: keyof typeof CARD8, bytes: Uint8Array, table9: readonly number[]): PkhexEventTable {
  const c = CARD8[source];
  const all = records(source, bytes, c.size);
  const rows = all.flatMap((d, i) => {
    const where = `${source} card ${i}`;
    const type = d[c.type]!;
    if (!c.types.includes(type)) fail(where, `has card type ${type}`);
    if (type !== 1) return [];
    const at = c.species;
    const raw = u16(d, at);
    const species = source === 'wc9' || source === 'wa9' ? raw + (table9[raw - FIRST_UNALIGNED_9] ?? 0) : raw;
    const [form, gender, level, , nature, ability, shinyType] = d.subarray(at + 2, at + 9);
    // Legends: Z-A numbers its shiny types apart: 0 and 1 never, 2 always, 4 a fixed PID.
    if (source === 'wa9' ? ![0, 1, 2, 4].includes(shinyType!) : shinyType! > 4) fail(where, `has shiny type ${shinyType}`);
    const id32 = u32(d, c.id32);
    const pid = u32(d, c.pid);
    const home = u16(d, 8) >= 9000;
    let shiny: 'always' | 'possible' | 'never';
    if (source === 'wa9') shiny = shinyType === 2 ? 'always' : shinyType === 4 && id32 !== 0 ? fixedShiny(pid, id32) : 'never';
    else if (shinyType === 0) shiny = 'never';
    else if (shinyType === 1) shiny = 'possible';
    else if (shinyType !== 4) shiny = 'always';
    else if (source === 'wc8' && home && id32 === 0 && pid !== 0) shiny = 'possible';
    else shiny = id32 === 0 ? 'never' : fixedShiny(pid, id32);
    return [checked(where, {
      species, form: form!, level: level!, moves: movesAt(d, c.moves),
      ...shinyRow(shiny),
      ...genderOf(where, gender!, [2, 3]),
      ...(source === 'wa9' && nature! >= 25 ? {} : natureOf(where, nature!)),
      ...abilityOf(where, ability!), ...ivsAt(where, d, c.ivs),
      ball: u16(d, c.ball) || c.defaultBall,
    }, c.highest)];
  });
  return { cards: all.length, rows };
}

/** Block order of an encrypted Generation 4 Pokemon, `BlockPosition` of `PokeCrypto.cs`: 24 orders, of which the first 8 repeat. */
const BLOCK_ORDER = [
  '0123', '0132', '0213', '0312', '0231', '0321', '1023', '1032', '2013', '3012', '2031', '3021',
  '1203', '1302', '2103', '3102', '2301', '3201', '1230', '1320', '2130', '3120', '2310', '3210',
];

function cryptWords(data: Uint8Array, seed: number): void {
  for (let at = 0; at < data.length; at += 2) {
    seed = (Math.imul(0x41c64e6d, seed) + 0x6073) >>> 0;
    data[at]! ^= (seed >>> 16) & 0xff;
    data[at + 1]! ^= seed >>> 24;
  }
}

/** The 236-byte party Pokemon inside a Generation 4 card, decrypted when the card stores it encrypted. */
export function pk4Of(stored: Uint8Array): Uint8Array {
  const data = Uint8Array.from(stored);
  if (u32(data, 0x64) === 0) return data;
  const pid = u32(data, 0);
  cryptWords(data.subarray(8, 136), u16(data, 6));
  cryptWords(data.subarray(136), pid);
  const blocks = data.slice(8, 136);
  [...BLOCK_ORDER[((pid >>> 13) & 31) % 24]!].forEach((from, to) => data.set(blocks.subarray(Number(from) * 32, (Number(from) + 1) * 32), 8 + to * 32));
  return data;
}

const MANAPHY = 490;

/** Generation 4: 0x358-byte cards, each starting with a gift type and, for a Pokemon, a party Pokemon at offset 8. */
export function decodeWc4(bytes: Uint8Array): PkhexEventTable {
  const all = records('wc4', bytes, 0x358);
  const rows = all.flatMap((d, i): PkhexEventRow[] => {
    const where = `wc4 card ${i}`;
    const type = u16(d, 0);
    if (type < 1 || type > 15) fail(where, `has gift type ${type}`);
    // 1 Pokemon, 2 Egg, 7 Manaphy Egg, 13 Pokemon from the movie. The rest give no Pokemon.
    if (type === 7) return [{ species: MANAPHY, form: 0, level: 1, moves: [294, 145, 346], shiny: 'possible', ball: 4 }];
    if (type !== 1 && type !== 2 && type !== 13) return [];
    const pk = pk4Of(d.subarray(8, 8 + 236));
    const sum = Array.from({ length: 64 }, (_, w) => u16(pk, 8 + w * 2)).reduce((a, b) => (a + b) & 0xffff, 0);
    if (sum !== u16(pk, 6)) fail(where, 'holds a Pokemon whose checksum does not match');
    const egg = type === 2;
    const pid = u32(pk, 0);
    // PID 1 asks for a random PID that is not shiny, so it fixes neither gender nor nature.
    const fixed = pid > 1;
    const id32 = u32(pk, 0x0c);
    const shiny = egg ? 'possible' : fixed && (((pid >>> 16) ^ pid ^ (id32 >>> 16) ^ id32) & 0xffff) < 8 ? 'always' : 'never';
    const ivWord = u32(pk, 0x38) & 0x3fff_ffff;
    const ball = Math.max(pk[0x83]!, pk[0x86]!);
    const gender = (pk[0x40]! >> 1) & 3;
    return [checked(where, {
      species: u16(pk, 8), form: pk[0x40]! >> 3,
      // The level the Pokemon arrives at is its party level. An Egg has none and hatches at level 1.
      level: egg ? 1 : pk[0x8c]!,
      moves: movesAt(pk, 0x28),
      ...shinyRow(shiny),
      ...(fixed && gender !== 2 ? { gender: gender as 0 | 1 } : {}),
      ...(fixed ? { nature: pid % 25, ability: (pid & 1) as 0 | 1 } : {}),
      ...(ivWord ? { ivs: Object.fromEntries(IV_ORDER.map((stat, n) => [stat, (ivWord >>> (n * 5)) & 31])) } : {}),
      ...(ball ? { ball } : {}),
    }, 493)];
  });
  return { cards: all.length, rows };
}

/** Reads the files into the extract. */
export function extractPkhexEvent(files: Readonly<Record<string, Uint8Array>>, commit: string): PkhexEventData {
  for (const file of PKHEX_EVENT_FILES) if (files[file] === undefined) fail(file, 'is missing');
  const bytes = (source: PkhexEventSource) => files[PKHEX_EVENT_SOURCES[source].file]!;
  const text = (file: string) => new TextDecoder().decode(files[file]!);
  const table9 = decodeSpeciesTable(text(PKHEX_SPECIES_CONVERTER_FILE));
  const sources: Record<PkhexEventSource, PkhexEventTable> = {
    event1: decodeEvent1(bytes('event1')),
    event2: decodeEvent2(bytes('event2')),
    wc3: decodeWc3(text(PKHEX_EVENT_SOURCES.wc3.file)),
    pcny: decodePcny(bytes('pcny')),
    pcjp: decodePcjp(text(PKHEX_EVENT_SOURCES.pcjp.file), text(PKHEX_PCJP_GIFT_FILE)),
    wc4: decodeWc4(bytes('wc4')),
    pgf: decodePgf(bytes('pgf')),
    wc6: cards67('wc6', bytes('wc6'), 0x108, 0),
    wc6full: cards67('wc6full', bytes('wc6full'), 0x310, 0x208),
    wc7: cards67('wc7', bytes('wc7'), 0x108, 0),
    wc7full: cards67('wc7full', bytes('wc7full'), 0x310, 0x208),
    wb7full: cards67('wb7full', bytes('wb7full'), 0x310, 0x208),
    wc8: decodeCard8('wc8', bytes('wc8'), table9),
    wb8: decodeCard8('wb8', bytes('wb8'), table9),
    wa8: decodeCard8('wa8', bytes('wa8'), table9),
    wc9: decodeCard8('wc9', bytes('wc9'), table9),
    wa9: decodeCard8('wa9', bytes('wa9'), table9),
  };
  return {
    repo: PKHEX_REPO_URL,
    commit,
    files: Object.fromEntries(PKHEX_EVENT_FILES.map(file => [file, sha256(Buffer.from(files[file]!))])),
    sources,
  };
}

/** Blobless, depth-1 fetch of the pinned commit, then `git show` of each file read. */
export async function clonePkhexEvent(): Promise<PkhexEventData> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-pkhex-event-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', PKHEX_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', PKHEX_COMMIT);
    const files: Record<string, Uint8Array> = {};
    for (const file of PKHEX_EVENT_FILES) files[file] = await git('show', `${PKHEX_COMMIT}:${file}`);
    return extractPkhexEvent(files, PKHEX_COMMIT);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchPkhexEventSource(deps: PkhexEventDeps): Promise<{ value: PkhexEventData; fetchedAt: string }> {
  const entry = await deps.cache.get('pkhexevent', 'extract', `git show ${PKHEX_REPO_URL} ${PKHEX_COMMIT} ${PKHEX_EVENT_KEY}`, null, async () =>
    JSON.stringify(await (deps.fetchPkhexEvent ?? clonePkhexEvent)()),
  );
  return { value: JSON.parse(entry.body) as PkhexEventData, fetchedAt: entry.fetchedAt };
}

export const pkhexEventAdapter = sourceAdapter({
  refresh: 'pkhexevent',
  seed: 'rawPkhexEvent',
  fixture: 'pkhexevent',
  fetch: cache => fetchPkhexEventSource({ cache }),
  check(value: PkhexEventData) {
    if (value.commit !== PKHEX_COMMIT) throw new Error(`PKHeX event cache holds commit ${value.commit}, expected ${PKHEX_COMMIT}`);
    if (value.files[PKHEX_LICENSE_FILE] !== PKHEX_LICENSE_SHA256) throw new Error(`PKHeX event LICENSE hash is ${value.files[PKHEX_LICENSE_FILE]}, expected ${PKHEX_LICENSE_SHA256}`);
    for (const source of PKHEX_EVENT_SOURCE_NAMES) if (!value.sources?.[source]?.rows.length) throw new Error(`PKHeX event cache holds no ${source} rows`);
  },
  record: (fetched: Fetched<PkhexEventData>) => licensedRecord(fetched, 'GPL-3.0-or-later', PKHEX_LICENSE_FILE),
});
