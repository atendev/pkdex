import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { sourceAdapter, type Fetched } from './adapter';
import type { SourceCache } from './cache';
import { compareCodeUnits } from './hash';

const execFileAsync = promisify(execFile);

export const SPRITES_REPO_URL = 'https://github.com/PokeAPI/sprites.git';

export interface SpriteTree {
  /** Pinned PokeAPI/sprites commit. */
  commit: string;
  /** Every file path in the commit's tree, sorted by code unit. */
  files: string[];
}

/** Blobless, no-checkout, depth-1 clone plus `git ls-tree` (spec 9.1). No HEAD requests. */
export async function cloneSpriteTree(): Promise<SpriteTree> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-sprites-'));
  try {
    const git = async (...args: string[]) =>
      (await execFileAsync('git', args, { maxBuffer: 512 * 1024 * 1024 })).stdout;
    await git('clone', '--quiet', '--filter=blob:none', '--no-checkout', '--depth', '1', SPRITES_REPO_URL, dir);
    const commit = (await git('-C', dir, 'rev-parse', 'HEAD')).trim();
    const files = (await git('-C', dir, 'ls-tree', '-r', '--name-only', 'HEAD'))
      .split('\n')
      .filter(Boolean)
      .sort(compareCodeUnits);
    return { commit, files };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchSpriteTree(cache: SourceCache, read: () => Promise<SpriteTree> = cloneSpriteTree): Promise<Fetched<SpriteTree>> {
  const entry = await cache.get('sprites', 'tree', `git ls-tree ${SPRITES_REPO_URL} HEAD`, null, async () => JSON.stringify(await read()));
  return { value: JSON.parse(entry.body) as SpriteTree, fetchedAt: entry.fetchedAt };
}

export const spritesAdapter = sourceAdapter({
  refresh: 'sprites',
  seed: 'rawSpriteTree',
  fixture: 'spriteTree',
  fetch: cache => fetchSpriteTree(cache),
  check(_: SpriteTree) {},
  record: ({ value }: Fetched<SpriteTree>) => ({ commit: value.commit, files: value.files.length }),
});
