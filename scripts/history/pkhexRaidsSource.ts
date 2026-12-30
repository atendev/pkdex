import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { licensedRecord, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { decodeRaids, PKHEX_RAID_CODE, PKHEX_RAID_PKL, type PkhexOutbreakRow, type PkhexRaidRow } from './pkhexRaids';
import { PKHEX_COMMIT, PKHEX_LICENSE_FILE, PKHEX_LICENSE_SHA256, PKHEX_REPO_URL } from './pkhexSource';

const execFileAsync = promisify(execFile);

export const PKHEX_RAID_FILES: readonly string[] = [...PKHEX_RAID_PKL, ...PKHEX_RAID_CODE, PKHEX_LICENSE_FILE];

/** The extract the cache holds and the build reads. Numbers, flags and ids only. */
export interface PkhexRaidData {
  repo: string;
  commit: string;
  /** SHA-256 of each file read, with the licence file. */
  files: Record<string, string>;
  raids: PkhexRaidRow[];
  outbreaks: PkhexOutbreakRow[];
}

export interface PkhexRaidDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract of the pinned commit. */
  fetchPkhexRaids?: () => Promise<PkhexRaidData>;
}

/** Blobless, depth-1 fetch of the pinned commit, then `git show` of each file read. */
export async function clonePkhexRaids(): Promise<PkhexRaidData> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-pkhex-raids-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024, encoding: 'buffer' })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', PKHEX_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', PKHEX_COMMIT);
    const files: Record<string, Uint8Array> = {};
    for (const file of PKHEX_RAID_FILES) files[file] = await git('show', `${PKHEX_COMMIT}:${file}`);
    return {
      repo: PKHEX_REPO_URL,
      commit: PKHEX_COMMIT,
      files: Object.fromEntries(PKHEX_RAID_FILES.map(file => [file, sha256(Buffer.from(files[file]!))])),
      ...decodeRaids(files),
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchPkhexRaidSource(deps: PkhexRaidDeps): Promise<{ value: PkhexRaidData; fetchedAt: string }> {
  const entry = await deps.cache.get('pkhexraids', 'extract', `git show ${PKHEX_REPO_URL} ${PKHEX_COMMIT} raid and outbreak files`, null, async () =>
    JSON.stringify(await (deps.fetchPkhexRaids ?? clonePkhexRaids)()),
  );
  return { value: JSON.parse(entry.body) as PkhexRaidData, fetchedAt: entry.fetchedAt };
}

export const pkhexRaidsAdapter = sourceAdapter({
  refresh: 'pkhexraids',
  seed: 'rawPkhexRaids',
  fixture: 'pkhexraids',
  fetch: cache => fetchPkhexRaidSource({ cache }),
  check(value: PkhexRaidData) {
    if (value.commit !== PKHEX_COMMIT) throw new Error(`PKHeX raid cache holds commit ${value.commit}, expected ${PKHEX_COMMIT}`);
    if (value.files[PKHEX_LICENSE_FILE] !== PKHEX_LICENSE_SHA256) throw new Error(`PKHeX raid LICENSE hash is ${value.files[PKHEX_LICENSE_FILE]}, expected ${PKHEX_LICENSE_SHA256}`);
    if (!value.raids?.length || !value.outbreaks?.length) throw new Error('PKHeX raid cache holds no rows');
  },
  record: (fetched: Fetched<PkhexRaidData>) => licensedRecord(fetched, 'GPL-3.0-or-later', PKHEX_LICENSE_FILE),
});
