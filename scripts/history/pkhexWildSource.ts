import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { licensedRecord, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { PKHEX_COMMIT, PKHEX_LICENSE_FILE, PKHEX_LICENSE_SHA256, PKHEX_REPO_URL } from './pkhexSource';

const execFileAsync = promisify(execFile);

/** The wild tables are read at the same pinned commit as the personal tables, so one pin moves both. */
export const PKHEX_WILD_DIR = 'PKHeX.Core/Resources/legality/wild';

/** The wild files read, in release order. Each is one game's file. Of the underground files only the species are kept. The static, gift, trade, raid, outbreak and Pokemon GO files are not read. */
export const PKHEX_WILD_GAMES = ['la', 'bd', 'sp', 'sv', 'za', 'hyperspace'] as const;
export type PkhexWildGame = (typeof PKHEX_WILD_GAMES)[number];

/** The Grand Underground files of Brilliant Diamond and Shining Pearl, read only for the species they name (ADR 0005). Their levels and tables have no stated meaning. */
const PKHEX_UNDERGROUND_GAMES = ['bd', 'sp'] as const;
export type PkhexUndergroundGame = (typeof PKHEX_UNDERGROUND_GAMES)[number];
/** The files of Generations 6 and 7, read by place, only to check the rows that fill PokeAPI's encounter holes. */
export const PKHEX_SLOT_GAMES = ['x', 'y', 'or', 'as', 'sn', 'mn', 'us', 'um'] as const;
export type PkhexSlotGame = (typeof PKHEX_SLOT_GAMES)[number];
type PkhexWildFile = PkhexWildGame | `${PkhexUndergroundGame}Underground` | PkhexSlotGame;

interface Layout {
  file: string;
  /** The two-byte tag the file starts with. */
  tag: string;
  /** Width of the offset table entries: `4` for 32-bit offsets, `2` for 16-bit offsets. */
  offsetWidth: 4 | 2;
  /** Bytes per slot. */
  slotSize: number;
  /** Highest national number a slot may name. */
  species: number;
}

/**
 * The container and slot layouts, read from `BinLinkerAccessor*.cs` and the `EncounterArea*.cs` loaders of the pinned commit. Only offsets are kept here.
 * A container is a tag, a 16-bit count and `count + 1` offsets, and each entry is one area.
 * `la`: the area starts with a count of location numbers (bytes), those numbers, padding to an even length, a slot type and a slot count, then 8-byte slots:
 * species (16-bit), form, alpha, minimum level, maximum level, gender, flawless IV count.
 * `bd` and `sp`: the area starts with a 16-bit location, a slot type and a spare byte, then 4-byte slots: a 16-bit word with the species in its low 10 bits and
 * the form in its top 5, a minimum level and a maximum level.
 * `sv`: the area starts with a location byte, a spare byte, a byte for the cross-from location and a spare byte, then 8-byte slots: species (16-bit), form, gender,
 * minimum level, maximum level, time mask, weather mask.
 * `za` and `hyperspace`: a 16-bit location and 2 reserved bytes, then 8-byte slots: species (16-bit), form, gender, minimum level, maximum level, alpha, shiny.
 */
const LAYOUTS: Readonly<Record<PkhexWildFile, Layout>> = {
  la: { file: `${PKHEX_WILD_DIR}/Gen8/encounter_la.pkl`, tag: 'la', offsetWidth: 4, slotSize: 8, species: 905 },
  bd: { file: `${PKHEX_WILD_DIR}/Gen8/encounter_bd.pkl`, tag: 'bs', offsetWidth: 4, slotSize: 4, species: 493 },
  sp: { file: `${PKHEX_WILD_DIR}/Gen8/encounter_sp.pkl`, tag: 'bs', offsetWidth: 4, slotSize: 4, species: 493 },
  bdUnderground: { file: `${PKHEX_WILD_DIR}/Gen8/encounter_bd_underground.pkl`, tag: 'bs', offsetWidth: 4, slotSize: 4, species: 493 },
  spUnderground: { file: `${PKHEX_WILD_DIR}/Gen8/encounter_sp_underground.pkl`, tag: 'bs', offsetWidth: 4, slotSize: 4, species: 493 },
  sv: { file: `${PKHEX_WILD_DIR}/Gen9/encounter_wild_paldea.pkl`, tag: 'sv', offsetWidth: 4, slotSize: 8, species: 1025 },
  za: { file: `${PKHEX_WILD_DIR}/Gen9/encounter_za.pkl`, tag: 'za', offsetWidth: 2, slotSize: 8, species: 1025 },
  hyperspace: { file: `${PKHEX_WILD_DIR}/Gen9/encounter_hyperspace_za.pkl`, tag: 'za', offsetWidth: 2, slotSize: 8, species: 1025 },
  x: { file: `${PKHEX_WILD_DIR}/Gen6/encounter_x.pkl`, tag: 'xy', offsetWidth: 4, slotSize: 4, species: 721 },
  y: { file: `${PKHEX_WILD_DIR}/Gen6/encounter_y.pkl`, tag: 'xy', offsetWidth: 4, slotSize: 4, species: 721 },
  or: { file: `${PKHEX_WILD_DIR}/Gen6/encounter_or.pkl`, tag: 'ao', offsetWidth: 4, slotSize: 4, species: 721 },
  as: { file: `${PKHEX_WILD_DIR}/Gen6/encounter_as.pkl`, tag: 'ao', offsetWidth: 4, slotSize: 4, species: 721 },
  sn: { file: `${PKHEX_WILD_DIR}/Gen7/encounter_sn.pkl`, tag: 'sm', offsetWidth: 4, slotSize: 4, species: 807 },
  mn: { file: `${PKHEX_WILD_DIR}/Gen7/encounter_mn.pkl`, tag: 'sm', offsetWidth: 4, slotSize: 4, species: 807 },
  us: { file: `${PKHEX_WILD_DIR}/Gen7/encounter_us.pkl`, tag: 'uu', offsetWidth: 4, slotSize: 4, species: 807 },
  um: { file: `${PKHEX_WILD_DIR}/Gen7/encounter_um.pkl`, tag: 'uu', offsetWidth: 4, slotSize: 4, species: 807 },
};

export const PKHEX_FIXED_FILE = `${PKHEX_WILD_DIR}/Gen9/encounter_fixed_paldea.pkl`;

/** The only files read: one binary file per game, the two underground files and the licence. No text file is read, so no game text ships (spec 6). */
export const pkhexWildFile = (game: PkhexWildFile): string => LAYOUTS[game].file;
export const PKHEX_WILD_FILES: readonly string[] = [...PKHEX_WILD_GAMES.map(pkhexWildFile), ...PKHEX_UNDERGROUND_GAMES.map(game => pkhexWildFile(`${game}Underground`)), PKHEX_FIXED_FILE, ...PKHEX_SLOT_GAMES.map(pkhexWildFile), PKHEX_LICENSE_FILE];
const PKHEX_WILD_DIR_KEY = `fixed_paldea+tera ${PKHEX_WILD_DIR}/Gen*/encounter_{la,bd,sp,bd_underground,sp_underground,wild_paldea,za,hyperspace_za,x,y,or,as,sn,mn,us,um}.pkl`;

/** One game's file, decoded. Every `[species, form, minLevel, maxLevel]` row is one (species, form) pair with the lowest minimum and the highest maximum over all its slots. */
export interface PkhexWildTable {
  /** Areas in the file, empty ones included. */
  areas: number;
  /** Slots in the file. */
  slots: number;
  /** Sorted by species, then form. */
  rows: [species: number, form: number, minLevel: number, maxLevel: number][];
}

/** The compact extract of the wild files that the cache holds and the build reads. Numbers only. */
export interface PkhexWildData {
  repo: string;
  commit: string;
  /** SHA-256 of each file read, with the licence file. */
  files: Record<string, string>;
  games: Record<PkhexWildGame, PkhexWildTable>;
  /** The national numbers each game's underground file names, ascending. */
  underground: Record<PkhexUndergroundGame, number[]>;
  /** The Generation 6 and 7 files by place: location number, species, form and level range, one row for each pair at a location. */
  slots: Record<PkhexSlotGame, [location: number, species: number, form: number, minLevel: number, maxLevel: number][]>;
  /** The fixed spawns of Scarlet and Violet: species, form, level, the location numbers, up to four, and whether it is a wild Tera battle. */
  fixed: [species: number, form: number, level: number, locations: number[], tera: boolean][];
}

/** Reads the 20-byte records of the fixed spawn file: species, form, level, at byte 5 the Tera type, which only a wild Tera battle has, then at byte 16 four location numbers, 0 for none. */
export function decodeFixed(bytes: Uint8Array): PkhexWildData['fixed'] {
  const size = 0x14;
  if (bytes.length === 0 || bytes.length % size !== 0) fail(PKHEX_FIXED_FILE, `is ${bytes.length} bytes, which is not a whole number of ${size}-byte records`);
  return Array.from({ length: bytes.length / size }, (_, i) => {
    const at = i * size;
    const species = bytes[at]! | (bytes[at + 1]! << 8);
    const [form, level] = [bytes[at + 2]!, bytes[at + 3]!];
    if (species < 1 || species > 1025 || level < 1 || level > 100) fail(PKHEX_FIXED_FILE, `record ${i} holds species ${species} at level ${level}`);
    return [species, form, level, [...bytes.subarray(at + 16, at + 20)].filter(n => n !== 0), bytes[at + 5] !== 0];
  });
}

export interface PkhexWildDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract of the pinned commit. */
  fetchPkhexWild?: () => Promise<PkhexWildData>;
}

const fail = (where: string, why: string): never => { throw new Error(`PKHeX wild ${where}: ${why}`); };

/** Splits the container into its areas. A tag, a count, an offset table or an area that does not tile the file exactly fails. */
function areasOf(game: PkhexWildFile, bytes: Uint8Array): Uint8Array[] {
  const { tag, offsetWidth } = LAYOUTS[game];
  if (bytes.length < 4) return fail(game, `is ${bytes.length} bytes, shorter than its header`);
  const found = String.fromCharCode(bytes[0]!, bytes[1]!);
  if (found !== tag) return fail(game, `starts with the tag "${found}", expected "${tag}"`);
  const count = bytes[2]! | (bytes[3]! << 8);
  const table = 4 + (count + 1) * offsetWidth;
  if (bytes.length < table) return fail(game, `is ${bytes.length} bytes, shorter than its ${count + 1} offsets`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const at = (i: number) => (offsetWidth === 4 ? view.getUint32(4 + i * 4, true) : view.getUint16(4 + i * 2, true));
  if (at(0) !== table) fail(game, `its first area starts at ${at(0)}, after the offset table that ends at ${table}`);
  if (at(count) !== bytes.length) fail(game, `its last area ends at ${at(count)}, and the file is ${bytes.length} bytes`);
  const out: Uint8Array[] = [];
  for (let i = 0; i < count; i++) {
    if (at(i) > at(i + 1)) fail(`${game} area ${i}`, `starts at ${at(i)} and ends at ${at(i + 1)}`);
    out.push(bytes.subarray(at(i), at(i + 1)));
  }
  return out;
}

/** The slot bytes of one area, after its header. A header or slot list that is not a whole number of slots fails with the game and area. */
function slotsOf(game: PkhexWildFile, index: number, area: Uint8Array): Uint8Array {
  const { slotSize } = LAYOUTS[game];
  const where = `${game} area ${index}`;
  if (game === 'la') {
    if (area.length < 2) return fail(where, 'is shorter than its header');
    let header = area[0]! + 1;
    header += header & 1;
    if (area.length < header + 2) return fail(where, 'is shorter than its header');
    const count = area[header + 1]!;
    const end = header + 2 + count * slotSize;
    if (area.length < end) return fail(where, `holds ${area.length - header - 2} slot bytes for ${count} slots of ${slotSize}`);
    // The container pads each area to a multiple of 4 bytes, with zeros.
    if (area.length - end > 3 || area.length % 4 !== 0 || area.subarray(end).some(b => b !== 0)) fail(where, `holds ${area.length - end} bytes after its ${count} slots, which are not zero padding to 4 bytes`);
    return area.subarray(header + 2, end);
  } else {
    if (area.length < 4) return fail(where, 'is shorter than its header');
    const body = area.subarray(4);
    if (body.length % slotSize !== 0) fail(where, `holds ${body.length} slot bytes, which is not a whole number of ${slotSize}-byte slots`);
    return body;
  }
}

/** Decodes one wild file into the species, form and level range of each pair. A stray byte, a level outside 1 to 100, a minimum above its maximum or a species out of range fails with the game and area. */
export function decodeWild(game: PkhexWildFile, bytes: Uint8Array): PkhexWildTable {
  const { slotSize, species: highest } = LAYOUTS[game];
  const pairs = new Map<number, [number, number, number, number]>();
  let slots = 0;
  const areas = areasOf(game, bytes);
  areas.forEach((area, index) => {
    const body = slotsOf(game, index, area);
    for (let at = 0; at < body.length; at += slotSize) {
      const word = body[at]! | (body[at + 1]! << 8);
      const [species, form, min, max] = slotSize === 4 ? [word & 0x3ff, word >> 11, body[at + 2]!, body[at + 3]!] : [word, body[at + 2]!, body[at + 4]!, body[at + 5]!];
      const where = `${game} area ${index} slot ${at / slotSize}`;
      if (slotSize === 4 && (word & 0x400) !== 0) fail(where, 'sets the bit between the species and the form');
      if (species < 1 || species > highest) fail(where, `names species ${species}, outside 1 to ${highest}`);
      if (min < 1 || max > 100 || min > max) fail(where, `has levels ${min} to ${max}`);
      const key = species * 256 + form;
      const row = pairs.get(key);
      if (row) { row[2] = Math.min(row[2], min); row[3] = Math.max(row[3], max); } else pairs.set(key, [species, form, min, max]);
      slots++;
    }
  });
  return { areas: areas.length, slots, rows: [...pairs.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]) };
}

/** The pairs of each location of a Generation 6 or 7 file, sorted. An area starts with its location number. */
export function decodeSlots(game: PkhexSlotGame, bytes: Uint8Array): PkhexWildData['slots'][PkhexSlotGame] {
  const { slotSize, species: highest } = LAYOUTS[game];
  const pairs = new Map<string, [number, number, number, number, number]>();
  areasOf(game, bytes).forEach((area, index) => {
    const body = slotsOf(game, index, area);
    const location = area[0]! | (area[1]! << 8);
    for (let at = 0; at < body.length; at += slotSize) {
      const word = body[at]! | (body[at + 1]! << 8);
      const [species, form, min, max] = [word & 0x3ff, word >> 11, body[at + 2]!, body[at + 3]!];
      const where = `${game} area ${index} slot ${at / slotSize}`;
      // Species 0 is an unused slot of a fixed-size list.
      if (species === 0) continue;
      if (species > highest) fail(where, `names species ${species}, outside 1 to ${highest}`);
      if (min < 1 || max > 100 || min > max) fail(where, `has levels ${min} to ${max}`);
      const key = `${location}:${species}:${form}`;
      const row = pairs.get(key);
      if (row) { row[3] = Math.min(row[3], min); row[4] = Math.max(row[4], max); } else pairs.set(key, [location, species, form, min, max]);
    }
  });
  return [...pairs.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
}

/** Reads the files into the extract. */
export function extractPkhexWild(files: Readonly<Record<string, Uint8Array>>, commit: string): PkhexWildData {
  for (const file of PKHEX_WILD_FILES) if (files[file] === undefined) fail(file, 'is missing');
  return {
    repo: PKHEX_REPO_URL,
    commit,
    files: Object.fromEntries(PKHEX_WILD_FILES.map(file => [file, sha256(Buffer.from(files[file]!))])),
    games: Object.fromEntries(PKHEX_WILD_GAMES.map(game => [game, decodeWild(game, files[pkhexWildFile(game)]!)])) as Record<PkhexWildGame, PkhexWildTable>,
    underground: Object.fromEntries(PKHEX_UNDERGROUND_GAMES.map(game => {
      const { rows } = decodeWild(`${game}Underground`, files[pkhexWildFile(`${game}Underground`)]!);
      return [game, [...new Set(rows.map(r => r[0]))]];
    })) as Record<PkhexUndergroundGame, number[]>,
    fixed: decodeFixed(files[PKHEX_FIXED_FILE]!),
    slots: Object.fromEntries(PKHEX_SLOT_GAMES.map(game => [game, decodeSlots(game, files[pkhexWildFile(game)]!)])) as PkhexWildData['slots'],
  };
}

/** Blobless, depth-1 fetch of the pinned commit, then `git show` of each file read. */
export async function clonePkhexWild(): Promise<PkhexWildData> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-pkhex-wild-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', PKHEX_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', PKHEX_COMMIT);
    const files: Record<string, Uint8Array> = {};
    for (const file of PKHEX_WILD_FILES) files[file] = await git('show', `${PKHEX_COMMIT}:${file}`);
    return extractPkhexWild(files, PKHEX_COMMIT);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchPkhexWildSource(deps: PkhexWildDeps): Promise<{ value: PkhexWildData; fetchedAt: string }> {
  const entry = await deps.cache.get('pkhexwild', 'extract', `git show ${PKHEX_REPO_URL} ${PKHEX_COMMIT} ${PKHEX_WILD_DIR_KEY}`, null, async () =>
    JSON.stringify(await (deps.fetchPkhexWild ?? clonePkhexWild)()),
  );
  const value = JSON.parse(entry.body) as PkhexWildData;
  return { value, fetchedAt: entry.fetchedAt };
}

export const pkhexWildAdapter = sourceAdapter({
  refresh: 'pkhexwild',
  seed: 'rawPkhexWild',
  fixture: 'pkhexwild',
  fetch: cache => fetchPkhexWildSource({ cache }),
  check(value: PkhexWildData) {
    if (value.commit !== PKHEX_COMMIT) throw new Error(`PKHeX wild cache holds commit ${value.commit}, expected ${PKHEX_COMMIT}`);
    if (value.files[PKHEX_LICENSE_FILE] !== PKHEX_LICENSE_SHA256) throw new Error(`PKHeX wild LICENSE hash is ${value.files[PKHEX_LICENSE_FILE]}, expected ${PKHEX_LICENSE_SHA256}`);
    for (const game of PKHEX_WILD_GAMES) if (!value.games?.[game]?.rows.length) throw new Error(`PKHeX wild cache holds no ${game} table`);
    for (const game of PKHEX_UNDERGROUND_GAMES) if (!value.underground?.[game]?.length) throw new Error(`PKHeX wild cache holds no ${game} underground species`);
  },
  record: (fetched: Fetched<PkhexWildData>) => licensedRecord(fetched, 'GPL-3.0-or-later', PKHEX_LICENSE_FILE),
});
