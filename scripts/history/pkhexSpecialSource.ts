import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import { licensedRecord, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { decodeSpecial, type PkhexSpecialRow } from './pkhexSpecial';
import { decodePersonal, PKHEX_COMMIT, PKHEX_LICENSE_FILE, PKHEX_LICENSE_SHA256, PKHEX_REPO_URL, pkhexTableFile } from './pkhexSource';

export type { PkhexSpecialRow } from './pkhexSpecial';

const execFileAsync = promisify(execFile);

export const PKHEX_SPECIAL_DIR = 'PKHeX.Core/Legality/Encounters/Data';

/** Every encounter list file, the excluded ones too: each list in them must be decoded or excluded by `pkhexSpecial.ts`. */
const LISTS: Readonly<Record<string, readonly string[]>> = {
  Gen1: ['1', '1GBEra', '1VC'],
  Gen2: ['2', '2GBEra'],
  Gen3: ['3Colo', '3ColoShadow', '3ColoTeams', '3FRLG', '3RSE', '3XD', '3XDShadow', '3XDTeams'],
  Gen4: ['4DPPt', '4HGSS'],
  Gen5: ['5B2W2', '5BW', '5Dream'],
  Gen6: ['6AO', '6XY'],
  Gen7: ['7GG', '7SM', '7USUM'],
  Gen8: ['8', '8Nest', '8a', '8b'],
  Gen9: ['9', '9a'],
};
export const PKHEX_SPECIAL_LISTS: readonly string[] = [
  ...Object.entries(LISTS).flatMap(([gen, names]) => names.map(name => `${PKHEX_SPECIAL_DIR}/${gen}/Encounters${name}.cs`)),
  `${PKHEX_SPECIAL_DIR}/Gen3/EncountersWC3.cs`,
];
/** Pokémon GO, which is no pkdex game. */
const PKHEX_GO_FILE = `${PKHEX_SPECIAL_DIR}/Live/EncountersGO.cs`;
/** The Black 2 and White 2 table says which DreamWorld species arrive with their hidden ability. */
const PERSONAL_FILE = pkhexTableFile('b2w2');
export const PKHEX_SPECIAL_FILES: readonly string[] = [...PKHEX_SPECIAL_LISTS, PERSONAL_FILE, PKHEX_LICENSE_FILE];

/** The extract the cache holds and the build reads. Numbers, flags and ids only. */
export interface PkhexSpecialData {
  repo: string;
  commit: string;
  /** SHA-256 of each file read, with the licence file. */
  files: Record<string, string>;
  rows: PkhexSpecialRow[];
}

export interface PkhexSpecialDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract of the pinned commit. */
  fetchPkhexSpecial?: () => Promise<PkhexSpecialData>;
}

const fail = (where: string, why: string): never => { throw new Error(`PKHeX special ${where}: ${why}`); };

function hiddenAbilities(bytes: Uint8Array): (species: number, form: number) => boolean {
  const table = decodePersonal('b2w2', bytes);
  const at = (name: (typeof table.fields)[number]) => table.fields.indexOf(name);
  return (species, form) => {
    const base = table.rows[species] ?? fail(PERSONAL_FILE, `has no row for species ${species}`);
    const row = form === 0 ? base : table.rows[base[at('formIndex')]! + form - 1] ?? fail(PERSONAL_FILE, `has no row for form ${form} of species ${species}`);
    return row[at('abilityH')] !== row[at('ability1')];
  };
}

/** Reads the files into the extract. */
export function extractPkhexSpecial(files: Readonly<Record<string, Uint8Array>>, commit: string): PkhexSpecialData {
  for (const file of PKHEX_SPECIAL_FILES) if (files[file] === undefined) fail(file, 'is missing');
  const text = new TextDecoder();
  return {
    repo: PKHEX_REPO_URL,
    commit,
    files: Object.fromEntries(PKHEX_SPECIAL_FILES.map(file => [file, sha256(Buffer.from(files[file]!))])),
    rows: decodeSpecial({
      sources: Object.fromEntries(PKHEX_SPECIAL_LISTS.map(file => [basename(file, '.cs'), text.decode(files[file])])),
      hasHidden: hiddenAbilities(files[PERSONAL_FILE]!),
    }),
  };
}

/** Blobless, depth-1 fetch of the pinned commit, then `git show` of each file read. A list file this does not know fails. */
export async function clonePkhexSpecial(): Promise<PkhexSpecialData> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-pkhex-special-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', PKHEX_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', PKHEX_COMMIT);
    const listed = (await git('ls-tree', '-r', '--name-only', PKHEX_COMMIT, PKHEX_SPECIAL_DIR)).toString().split('\n');
    for (const file of listed) {
      if (/\/Encounters[^/]*\.cs$/.test(file) && file !== PKHEX_GO_FILE && !PKHEX_SPECIAL_LISTS.includes(file)) fail(file, 'is a list file this does not know');
    }
    const files: Record<string, Uint8Array> = {};
    for (const file of PKHEX_SPECIAL_FILES) files[file] = await git('show', `${PKHEX_COMMIT}:${file}`);
    return extractPkhexSpecial(files, PKHEX_COMMIT);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchPkhexSpecialSource(deps: PkhexSpecialDeps): Promise<{ value: PkhexSpecialData; fetchedAt: string }> {
  const entry = await deps.cache.get('pkhexspecial', 'extract', `git show ${PKHEX_REPO_URL} ${PKHEX_COMMIT} ${PKHEX_SPECIAL_DIR}/Gen*/Encounters*.cs ${PERSONAL_FILE}`, null, async () =>
    JSON.stringify(await (deps.fetchPkhexSpecial ?? clonePkhexSpecial)()),
  );
  const value = JSON.parse(entry.body) as PkhexSpecialData;
  return { value, fetchedAt: entry.fetchedAt };
}

export const pkhexSpecialAdapter = sourceAdapter({
  refresh: 'pkhexspecial',
  seed: 'rawPkhexSpecial',
  fixture: 'pkhexspecial',
  fetch: cache => fetchPkhexSpecialSource({ cache }),
  check(value: PkhexSpecialData) {
    if (value.commit !== PKHEX_COMMIT) throw new Error(`PKHeX special cache holds commit ${value.commit}, expected ${PKHEX_COMMIT}`);
    if (value.files[PKHEX_LICENSE_FILE] !== PKHEX_LICENSE_SHA256) throw new Error(`PKHeX special LICENSE hash is ${value.files[PKHEX_LICENSE_FILE]}, expected ${PKHEX_LICENSE_SHA256}`);
    if (!value.rows?.length) throw new Error('PKHeX special cache holds no rows');
  },
  record: (fetched: Fetched<PkhexSpecialData>) => licensedRecord(fetched, 'GPL-3.0-or-later', PKHEX_LICENSE_FILE),
});
