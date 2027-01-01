import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { licensedRecord, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';

const execFileAsync = promisify(execFile);

export const POKEAPI_CSV_REPO_URL = 'https://github.com/PokeAPI/pokeapi.git';
export const POKEAPI_CSV_COMMIT = 'acf7a9d3a061c6865648e8dc6ce970ae664962fc';
export const POKEAPI_CSV_LICENSE_FILE = 'LICENSE.md';
/** SHA-256 of `LICENSE.md` at the pinned commit: the BSD 3-Clause text. */
export const POKEAPI_CSV_LICENSE_SHA256 = '1c04595dc662981c20956ae4251dfa7b62b475c345eddf98bc9b904cb2373f2c';
const CSV_DIR = 'data/v2/csv';
const ENGLISH = '9';

/**
 * The tables read, with the rows each holds at the pinned commit. The GraphQL API has no Conquest tables, so these are the repository's own CSV files.
 * Prose and name tables keep their English rows only, and the shared tables keep only the columns the build joins through.
 */
export const POKEAPI_CSV_TABLES = {
  abilities: { rows: 375, keep: ['id', 'identifier'] },
  ability_names: { rows: undefined, keep: ['ability_id', 'local_language_id', 'name'] },
  conquest_episode_names: { rows: 38 },
  conquest_episode_warriors: { rows: 40 },
  conquest_episodes: { rows: 38 },
  conquest_kingdom_names: { rows: 17 },
  conquest_kingdoms: { rows: 17 },
  conquest_max_links: { rows: 48400 },
  conquest_move_data: { rows: 123 },
  conquest_move_displacement_prose: { rows: 5 },
  conquest_move_displacements: { rows: 5 },
  conquest_move_effect_prose: { rows: 51 },
  conquest_move_range_prose: { rows: 21 },
  conquest_move_ranges: { rows: 21 },
  conquest_pokemon_abilities: { rows: 560 },
  conquest_pokemon_evolution: { rows: 113 },
  conquest_pokemon_moves: { rows: 200 },
  conquest_pokemon_stats: { rows: 1000 },
  conquest_stats: { rows: 6 },
  conquest_transformation_pokemon: { rows: 89 },
  conquest_transformation_warriors: { rows: 7 },
  conquest_warrior_archetypes: { rows: 30 },
  conquest_warrior_names: { rows: 201 },
  conquest_warrior_rank_stat_map: { rows: 968 },
  conquest_warrior_ranks: { rows: 242 },
  conquest_warrior_skill_names: { rows: 63 },
  conquest_warrior_skills: { rows: 63 },
  conquest_warrior_specialties: { rows: 297 },
  conquest_warrior_stats: { rows: 4 },
  conquest_warrior_transformation: { rows: 41 },
  conquest_warriors: { rows: 201 },
  items: { rows: 2223, keep: ['id', 'identifier'] },
  moves: { rows: 938, keep: ['id', 'identifier'] },
  pokeathlon_stats: { rows: 5, keep: ['id', 'identifier'] },
  pokemon_form_pokeathlon_stats: { rows: undefined },
  pokemon_species: { rows: 1025, keep: ['id', 'identifier', 'conquest_order'] },
  types: { rows: 21, keep: ['id', 'identifier'] },
} satisfies Record<string, { rows: number | undefined; keep?: readonly string[] }>;

export type PokeapiCsvTableName = keyof typeof POKEAPI_CSV_TABLES;
const TABLE_NAMES = Object.keys(POKEAPI_CSV_TABLES) as PokeapiCsvTableName[];
const tableFile = (name: PokeapiCsvTableName) => `${CSV_DIR}/${name}.csv`;
export const POKEAPI_CSV_FILES: readonly string[] = [...TABLE_NAMES.map(tableFile), POKEAPI_CSV_LICENSE_FILE];

export interface PokeapiCsvTable {
  header: string[];
  rows: string[][];
}

/** The extract of the CSV files that the cache holds and the build reads. */
export interface PokeapiCsvData {
  repo: string;
  commit: string;
  /** SHA-256 of each file read, with the licence file. */
  files: Record<string, string>;
  tables: Record<PokeapiCsvTableName, PokeapiCsvTable>;
}

export interface PokeapiCsvDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract of the pinned commit. */
  fetchPokeapiCsv?: () => Promise<PokeapiCsvData>;
}

const fail = (where: string, why: string): never => { throw new Error(`PokeAPI CSV ${where}: ${why}`); };

/** RFC 4180: quoted fields may hold commas, doubled quotes and line breaks. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    row.push(quoted === undefined ? plain! : quoted.replaceAll('""', '"'));
    if (end === ',') continue;
    rows.push(row);
    row = [];
  }
  // The match at the end of the text after the last line break is an empty row.
  return rows.filter(cells => cells.length > 1 || cells[0] !== '');
}

function readTable(name: PokeapiCsvTableName, text: string): PokeapiCsvTable {
  const spec: { rows: number | undefined; keep?: readonly string[] } = POKEAPI_CSV_TABLES[name];
  const [header, ...all] = parseCsv(text);
  if (header === undefined || all.some(row => row.length !== header.length)) return fail(tableFile(name), 'is not a table');
  const language = header.indexOf('local_language_id');
  const english = language < 0 ? all : all.filter(row => row[language] === ENGLISH);
  const keep = spec.keep ?? header;
  const columns = keep.map(column => {
    const at = header.indexOf(column);
    return at < 0 ? fail(tableFile(name), `has no column ${column}`) : at;
  });
  return { header: [...keep], rows: english.map(row => columns.map(at => row[at]!)) };
}

export function extractPokeapiCsv(files: Readonly<Record<string, Uint8Array>>, commit: string): PokeapiCsvData {
  for (const file of POKEAPI_CSV_FILES) if (files[file] === undefined) fail(file, 'is missing');
  const text = (file: string) => new TextDecoder().decode(files[file]!);
  return {
    repo: POKEAPI_CSV_REPO_URL,
    commit,
    files: Object.fromEntries(POKEAPI_CSV_FILES.map(file => [file, sha256(Buffer.from(files[file]!))])),
    tables: Object.fromEntries(TABLE_NAMES.map(name => [name, readTable(name, text(tableFile(name)))])) as Record<PokeapiCsvTableName, PokeapiCsvTable>,
  };
}

/** Blobless, depth-1 fetch of the pinned commit, then `git show` of each file read. */
export async function clonePokeapiCsv(): Promise<PokeapiCsvData> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-pokeapi-csv-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', POKEAPI_CSV_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', POKEAPI_CSV_COMMIT);
    const files: Record<string, Uint8Array> = {};
    for (const file of POKEAPI_CSV_FILES) files[file] = await git('show', `${POKEAPI_CSV_COMMIT}:${file}`);
    return extractPokeapiCsv(files, POKEAPI_CSV_COMMIT);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchPokeapiCsvSource(deps: PokeapiCsvDeps): Promise<{ value: PokeapiCsvData; fetchedAt: string }> {
  const entry = await deps.cache.get('pokeapi-csv', 'extract', `git show ${POKEAPI_CSV_REPO_URL} ${POKEAPI_CSV_COMMIT} ${POKEAPI_CSV_FILES.join(' ')}`, null, async () =>
    JSON.stringify(await (deps.fetchPokeapiCsv ?? clonePokeapiCsv)()),
  );
  return { value: JSON.parse(entry.body) as PokeapiCsvData, fetchedAt: entry.fetchedAt };
}

export const pokeapiCsvAdapter = sourceAdapter({
  refresh: 'pokeapi-csv',
  seed: 'rawPokeapiCsv',
  fixture: 'pokeapicsv',
  fetch: cache => fetchPokeapiCsvSource({ cache }),
  check(value: PokeapiCsvData) {
    if (value.commit !== POKEAPI_CSV_COMMIT) throw new Error(`PokeAPI CSV cache holds commit ${value.commit}, expected ${POKEAPI_CSV_COMMIT}`);
    if (value.files[POKEAPI_CSV_LICENSE_FILE] !== POKEAPI_CSV_LICENSE_SHA256) throw new Error(`PokeAPI CSV LICENSE.md hash is ${value.files[POKEAPI_CSV_LICENSE_FILE]}, expected ${POKEAPI_CSV_LICENSE_SHA256}`);
    for (const name of TABLE_NAMES) {
      const { rows } = POKEAPI_CSV_TABLES[name];
      const held = value.tables[name]?.rows.length;
      if (!held || (rows !== undefined && held !== rows)) throw new Error(`PokeAPI CSV cache holds ${held ?? 'no'} rows of ${name}, not ${rows ?? 'some'}`);
    }
  },
  record: (fetched: Fetched<PokeapiCsvData>) => licensedRecord(fetched, 'BSD-3-Clause', POKEAPI_CSV_LICENSE_FILE),
});
