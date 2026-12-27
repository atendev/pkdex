import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { toId } from '../ids/toId.ts';
import { licensedRecord, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';

const execFileAsync = promisify(execFile);

export const XDCODE_REPO_URL = 'https://github.com/PekanMmd/Pokemon-XD-Code.git';
/** `Fix 21 wrong table constants and three PAL record layouts`, 2026-10-30. */
export const XDCODE_COMMIT = 'ecb439a6a625be5a977d9cf43fd595e9ea798a06';
/** SHA-256 of the repository's `LICENSE` at the pinned commit: the GNU GPL version 2 text. */
export const XDCODE_LICENSE_SHA256 = 'c03cea027b4b40e4402fabd08557736727ec3d5bc54ad64ab6472de432198cad';
export const XDCODE_LICENSE_FILE = 'LICENSE';
export const XDCODE_MOVES_FILE = 'JSON/XD/Moves raw.json';
export const XDCODE_SPECIES_FILE = 'JSON/XD/Pokemon Stats raw.json';

export const XDCODE_COLOSSEUM_MOVES_FILE = 'JSON/Colosseum/Original Moves.json';

/** The only files read: two exports of XD's tables, XD's effect descriptions, Colosseum's move name list and the licence. Their name, description and category strings are never kept, so no game text ships (spec 6). */
export const XDCODE_EFFECTS_FILE = 'JSON/XD/Move Effects.json';
export const XDCODE_FILES: readonly string[] = [XDCODE_MOVES_FILE, XDCODE_SPECIES_FILE, XDCODE_EFFECTS_FILE, XDCODE_COLOSSEUM_MOVES_FILE, XDCODE_LICENSE_FILE];

/** The stats a "harshly lowers foes ..." effect can name, in the order of the numbers the extract keeps. */
export const XDCODE_HARSH_STATS = ['atk', 'def', 'spe', 'spa', 'spd', 'accuracy', 'evasion'] as const;
const HARSH_PHRASES: Readonly<Record<string, number>> = {
  'harshly lowers foes attack': 0, 'harshly lowers foes defense': 1, 'harshly lowers foes speed': 2, 'harshly lowers foes special attack': 3,
  'harshly lowers foes special defense': 4, 'harshly lowers foes accuracy': 5, 'harshly lowers foes evasion': 6,
};
/** Entries in the effects export, which is a list of descriptions indexed by effect number. */
export const XDCODE_EFFECT_ROWS = 218;
/** Slots in Colosseum's move name list. */
export const XDCODE_COLOSSEUM_MOVE_ROWS = 358;
/** The index of the first Shadow move, from `enums/XGMoves.swift` at the pinned commit. */
const FIRST_SHADOW_SLOT = 0x164;

/** The move fields the extract keeps, in column order. Flags are 0 or 1. `priority` is the byte as stored: values from 128 are negative. */
export const XDCODE_MOVE_FIELDS = [
  'priority', 'pp', 'type', 'target', 'accuracy', 'effectAccuracy', 'power', 'effect', 'category',
  'contact', 'protect', 'magicCoat', 'snatch', 'mirrorMove', 'kingsRock', 'sound', 'hm',
] as const;
export type XdCodeMoveField = (typeof XDCODE_MOVE_FIELDS)[number];

/** The species fields the extract keeps, in column order. */
export const XDCODE_SPECIES_FIELDS = [
  'hp', 'atk', 'def', 'spa', 'spd', 'spe', 'type1', 'type2', 'ability1', 'ability2', 'catchRate', 'baseExp', 'baseHappiness', 'genderRatio', 'levelUpRate',
] as const;
export type XdCodeSpeciesField = (typeof XDCODE_SPECIES_FIELDS)[number];

/** Every key a row of each export holds. An export with another key set is a new layout, and the extract fails until it is read again. */
const MOVE_KEYS = [
  'HMFlag', 'accuracy', 'basePower', 'category', 'contactFlag', 'description', 'displaysTypeMatchUpInSummaryScreenFlag', 'effect', 'effectAccuracy', 'kingsRockFlag',
  'magicCoatFlag', 'mirrorMoveFlag', 'moveAnimation', 'name', 'pp', 'priority', 'protectFlag', 'snatchFlag', 'soundBasedFlag', 'target', 'type',
];
const SPECIES_KEYS = [
  'ability1', 'ability2', 'attack', 'baseExp', 'baseHappiness', 'catchRate', 'cry', 'defense', 'evolutions', 'face', 'genderRatio', 'heldItem1', 'heldItem2', 'hp',
  'learnableTMs', 'learnableTutorMoves', 'levelUpMoves', 'levelUpRate', 'model', 'name', 'sp.attack', 'sp.defense', 'species', 'speed', 'type1', 'type2',
];

/** Rows in each export: the move table to the unused `????` entry and the species table to its last Generation 4 baby. */
export const XDCODE_MOVE_ROWS = 375;
export const XDCODE_SPECIES_ROWS = 415;

type Row = Record<string, unknown>;
/** One export's rows, kept as numbers in the column order of `fields`. `rows[n]` is the table's row n. */
export interface XdCodeTable<F extends string> {
  fields: F[];
  rows: number[][];
}

/** The compact extract of the exports that the cache holds and the build reads. Numbers only. */
export interface XdCodeData {
  repo: string;
  commit: string;
  /** SHA-256 of each file read, with the licence file. */
  files: Record<string, string>;
  moves: XdCodeTable<XdCodeMoveField>;
  species: XdCodeTable<XdCodeSpeciesField>;
  /** The effect numbers whose description says "harshly lowers foes <stat>", as `[effect, index into XDCODE_HARSH_STATS]`. The descriptions are not kept. */
  harshlyLowers: [number, number][];
  /** The ID of each name in Colosseum's move list, by slot. A slot that names no move is empty. */
  colosseumMoves: string[];
}

export interface XdCodeDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract of the pinned commit. */
  fetchXdCode?: () => Promise<XdCodeData>;
}

const fail = (where: string, why: string): never => { throw new Error(`XD-Code ${where}: ${why}`); };

/** An integer in a range, from a bare number or the `{ "Value": n }` wrapper the tool writes around an enumerated field. */
function int(row: Row, key: string, where: string, min: number, max: number): number {
  const raw = row[key];
  const value = typeof raw === 'object' && raw !== null && 'Value' in raw ? (raw as { Value: unknown }).Value : raw;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) return fail(where, `${key} is ${JSON.stringify(raw)}, outside ${min} to ${max}`);
  return value;
}

function flag(row: Row, key: string, where: string): number {
  const raw = row[key];
  if (typeof raw !== 'boolean') return fail(where, `${key} is ${JSON.stringify(raw)}, not a boolean`);
  return raw ? 1 : 0;
}

function sameKeys(rows: readonly Row[], keys: readonly string[], file: string): void {
  rows.forEach((row, i) => {
    const held = Object.keys(row).sort();
    if (held.length !== keys.length || held.some((key, k) => key !== keys[k])) fail(`${file} row ${i}`, `holds keys [${held.join(', ')}], not the ${keys.length} the extract was written for`);
  });
}

const parseRows = (text: string, file: string, count: number): Row[] => {
  const rows = JSON.parse(text) as unknown;
  if (!Array.isArray(rows) || rows.length !== count) return fail(file, `holds ${Array.isArray(rows) ? rows.length : 'no'} rows, not ${count}`);
  return rows as Row[];
};

/** Reads the move export into numbers. A key set, type, flag or range that is not the one the extract was written for fails with the file and row. */
export function decodeMoves(text: string): XdCodeTable<XdCodeMoveField> {
  const rows = parseRows(text, XDCODE_MOVES_FILE, XDCODE_MOVE_ROWS);
  sameKeys(rows, [...MOVE_KEYS].sort(), XDCODE_MOVES_FILE);
  return {
    fields: [...XDCODE_MOVE_FIELDS],
    rows: rows.map((row, i) => {
      const where = `${XDCODE_MOVES_FILE} row ${i}`;
      return [
        int(row, 'priority', where, 0, 255), int(row, 'pp', where, 0, 255), int(row, 'type', where, 0, 17), int(row, 'target', where, 0, 7),
        int(row, 'accuracy', where, 0, 100), int(row, 'effectAccuracy', where, 0, 100), int(row, 'basePower', where, 0, 255), int(row, 'effect', where, 0, 255),
        int(row, 'category', where, 0, 2),
        flag(row, 'contactFlag', where), flag(row, 'protectFlag', where), flag(row, 'magicCoatFlag', where), flag(row, 'snatchFlag', where),
        flag(row, 'mirrorMoveFlag', where), flag(row, 'kingsRockFlag', where), flag(row, 'soundBasedFlag', where), flag(row, 'HMFlag', where),
      ];
    }),
  };
}

/** Reads the species export into numbers. `heldItem`, learnsets, evolutions, models and every name are left behind. */
export function decodeSpecies(text: string): XdCodeTable<XdCodeSpeciesField> {
  const rows = parseRows(text, XDCODE_SPECIES_FILE, XDCODE_SPECIES_ROWS);
  sameKeys(rows, [...SPECIES_KEYS].sort(), XDCODE_SPECIES_FILE);
  return {
    fields: [...XDCODE_SPECIES_FIELDS],
    rows: rows.map((row, i) => {
      const where = `${XDCODE_SPECIES_FILE} row ${i}`;
      return [
        int(row, 'hp', where, 0, 255), int(row, 'attack', where, 0, 255), int(row, 'defense', where, 0, 255), int(row, 'sp.attack', where, 0, 255),
        int(row, 'sp.defense', where, 0, 255), int(row, 'speed', where, 0, 255), int(row, 'type1', where, 0, 17), int(row, 'type2', where, 0, 17),
        int(row, 'ability1', where, 0, 127), int(row, 'ability2', where, 0, 127), int(row, 'catchRate', where, 0, 255), int(row, 'baseExp', where, 0, 255),
        int(row, 'baseHappiness', where, 0, 255), int(row, 'genderRatio', where, 0, 255), int(row, 'levelUpRate', where, 0, 5),
      ];
    }),
  };
}

/**
 * Reads the effects export into the numbers it settles. The file is a list of description strings, indexed by effect number, with a trailing comma
 * that makes it invalid JSON, so the comma is removed before parsing. Only the effect numbers whose description is exactly one of the harsh stat drops are kept.
 */
export function decodeEffects(text: string): [number, number][] {
  const list = JSON.parse(text.trim().replace(/,\s*\]$/, ']')) as unknown;
  if (!Array.isArray(list) || list.length !== XDCODE_EFFECT_ROWS) return fail(XDCODE_EFFECTS_FILE, `holds ${Array.isArray(list) ? list.length : 'no'} entries, not ${XDCODE_EFFECT_ROWS}`);
  const out: [number, number][] = [];
  list.forEach((entry, effect) => {
    if (typeof entry !== 'string') return fail(`${XDCODE_EFFECTS_FILE} entry ${effect}`, 'is not a string');
    const stat = HARSH_PHRASES[entry.trim()];
    if (stat !== undefined) out.push([effect, stat]);
  });
  return out;
}

/**
 * Reads Colosseum's move list into join keys. The file has a trailing comma, which is removed before parsing. A list of another length, or one that names no
 * Shadow move, is an error: a move with no row in it is read as absent from the game.
 */
export function decodeColosseumMoves(text: string): string[] {
  const list = JSON.parse(text.trim().replace(/,\s*\]$/, ']')) as unknown;
  if (!Array.isArray(list) || list.length !== XDCODE_COLOSSEUM_MOVE_ROWS) return fail(XDCODE_COLOSSEUM_MOVES_FILE, `holds ${Array.isArray(list) ? list.length : 'no'} entries, not ${XDCODE_COLOSSEUM_MOVE_ROWS}`);
  const keys = list.map((name, slot) => {
    if (typeof name !== 'string') return fail(`${XDCODE_COLOSSEUM_MOVES_FILE} entry ${slot}`, 'is not a string');
    return name === '-' || name === '????' ? '' : toId(name);
  });
  if (!keys.slice(FIRST_SHADOW_SLOT).some(Boolean)) return fail(XDCODE_COLOSSEUM_MOVES_FILE, 'names no Shadow move');
  return keys;
}

/** Reads the exports into the extract. */
export function extractXdCode(files: Readonly<Record<string, Uint8Array>>, commit: string): XdCodeData {
  for (const file of XDCODE_FILES) if (files[file] === undefined) fail(file, 'is missing');
  const text = (file: string) => new TextDecoder().decode(files[file]!);
  return {
    repo: XDCODE_REPO_URL,
    commit,
    files: Object.fromEntries(XDCODE_FILES.map(file => [file, sha256(Buffer.from(files[file]!))])),
    moves: decodeMoves(text(XDCODE_MOVES_FILE)),
    species: decodeSpecies(text(XDCODE_SPECIES_FILE)),
    harshlyLowers: decodeEffects(text(XDCODE_EFFECTS_FILE)),
    colosseumMoves: decodeColosseumMoves(text(XDCODE_COLOSSEUM_MOVES_FILE)),
  };
}

/** Blobless, depth-1 fetch of the pinned commit, then `git show` of each file read. */
export async function cloneXdCode(): Promise<XdCodeData> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-xdcode-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', XDCODE_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', XDCODE_COMMIT);
    const files: Record<string, Uint8Array> = {};
    for (const file of XDCODE_FILES) files[file] = await git('show', `${XDCODE_COMMIT}:${file}`);
    return extractXdCode(files, XDCODE_COMMIT);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchXdCodeSource(deps: XdCodeDeps): Promise<{ value: XdCodeData; fetchedAt: string }> {
  const entry = await deps.cache.get('xdcode', 'extract', `git show ${XDCODE_REPO_URL} ${XDCODE_COMMIT} ${XDCODE_MOVES_FILE} ${XDCODE_SPECIES_FILE} ${XDCODE_EFFECTS_FILE} ${XDCODE_COLOSSEUM_MOVES_FILE}`, null, async () =>
    JSON.stringify(await (deps.fetchXdCode ?? cloneXdCode)()),
  );
  const value = JSON.parse(entry.body) as XdCodeData;
  return { value, fetchedAt: entry.fetchedAt };
}

export const xdCodeAdapter = sourceAdapter({
  refresh: 'xdcode',
  seed: 'rawXdCode',
  fixture: 'xdcode',
  fetch: cache => fetchXdCodeSource({ cache }),
  check(value: XdCodeData) {
    if (value.commit !== XDCODE_COMMIT) throw new Error(`XD-Code cache holds commit ${value.commit}, expected ${XDCODE_COMMIT}`);
    if (value.files[XDCODE_LICENSE_FILE] !== XDCODE_LICENSE_SHA256) throw new Error(`XD-Code LICENSE hash is ${value.files[XDCODE_LICENSE_FILE]}, expected ${XDCODE_LICENSE_SHA256}`);
    if (value.moves?.rows.length !== XDCODE_MOVE_ROWS || value.species?.rows.length !== XDCODE_SPECIES_ROWS || !value.harshlyLowers?.length || value.colosseumMoves?.length !== XDCODE_COLOSSEUM_MOVE_ROWS) throw new Error('XD-Code cache holds a table of another length');
  },
  record: (fetched: Fetched<XdCodeData>) => licensedRecord(fetched, 'GPL-2.0', XDCODE_LICENSE_FILE),
});
