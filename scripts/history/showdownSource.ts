import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { dateOf, sortKeys, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { compareCodeUnits, sha256 } from '../pipeline/hash';

const execFileAsync = promisify(execFile);

export const SHOWDOWN_REPO_URL = 'https://github.com/smogon/pokemon-showdown.git';
export const SHOWDOWN_COMMIT = '3d2b7c4d040a68d4c7790ba594699fa02ccbf070';
/** The only upstream mod pkdex reads, because no `@pkmn` package ships it. */
export const SHOWDOWN_MOD_DIR = 'data/mods/gen9legends';

export interface ShowdownMod {
  commit: string;
  /** Source text by file name, in code unit order. */
  files: Record<string, string>;
}

export interface ShowdownDeps {
  cache: SourceCache;
  /** Replaceable for tests. */
  fetchShowdownMod?: () => Promise<ShowdownMod>;
}

export async function cloneShowdownMod(): Promise<ShowdownMod> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-showdown-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 128 * 1024 * 1024 })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', SHOWDOWN_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', SHOWDOWN_COMMIT);
    const paths = (await git('ls-tree', '-r', '--name-only', SHOWDOWN_COMMIT, '--', `${SHOWDOWN_MOD_DIR}/`))
      .split('\n').filter(p => p.endsWith('.ts')).sort(compareCodeUnits);
    const files: Record<string, string> = {};
    for (const path of paths) files[path.slice(SHOWDOWN_MOD_DIR.length + 1)] = await git('show', `${SHOWDOWN_COMMIT}:${path}`);
    return { commit: SHOWDOWN_COMMIT, files };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchShowdownSource(deps: ShowdownDeps): Promise<{ value: ShowdownMod; fetchedAt: string }> {
  const entry = await deps.cache.get('showdown', 'gen9legends', `git show ${SHOWDOWN_REPO_URL} ${SHOWDOWN_COMMIT} ${SHOWDOWN_MOD_DIR}`, null, async () =>
    JSON.stringify(await (deps.fetchShowdownMod ?? cloneShowdownMod)()),
  );
  const value = JSON.parse(entry.body) as ShowdownMod;
  return { value, fetchedAt: entry.fetchedAt };
}

export const showdownAdapter = sourceAdapter({
  refresh: 'showdown',
  seed: 'rawShowdownMod',
  fixture: 'showdown',
  fetch: cache => fetchShowdownSource({ cache }),
  check(value: ShowdownMod) {
    if (value.commit !== SHOWDOWN_COMMIT) throw new Error(`showdown cache holds commit ${value.commit}, expected ${SHOWDOWN_COMMIT}`);
    if (!Object.keys(value.files).length) throw new Error(`showdown ${SHOWDOWN_MOD_DIR} has no files at ${SHOWDOWN_COMMIT}`);
  },
  /** The upstream mod read at a pinned commit, with the content hash of each file. */
  record: ({ value, fetchedAt }: Fetched<ShowdownMod>) => ({
    repo: SHOWDOWN_REPO_URL,
    commit: value.commit,
    dir: SHOWDOWN_MOD_DIR,
    fetched: dateOf(fetchedAt),
    files: sortKeys(Object.fromEntries(Object.entries(value.files).map(([name, body]) => [name, sha256(body)]))),
  }),
});
