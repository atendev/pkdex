import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { sha256 } from './hash';

export interface OutputFile {
  /** Path relative to the output root, with `/` separators. */
  path: string;
  content: string;
}

export interface WrittenFile {
  path: string;
  bytes: number;
  sha256: string;
}

export const stagingDirFor = (outDir: string): string => `${resolve(outDir)}.staging`;
const previousDirFor = (outDir: string): string => `${resolve(outDir)}.previous`;

/** Hashes the files the writer would produce, in path order. Needed before the write for the build manifest. */
export function describeFiles(files: readonly OutputFile[]): WrittenFile[] {
  return [...files]
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map(f => ({ path: f.path, bytes: Buffer.byteLength(f.content), sha256: sha256(f.content) }));
}

/** Deletes a staging or half-swapped directory a crashed build left beside the output. */
export async function cleanStale(outDir: string): Promise<void> {
  await rm(stagingDirFor(outDir), { recursive: true, force: true });
  await rm(previousDirFor(outDir), { recursive: true, force: true });
}

function assertSafePath(path: string): void {
  if (path.startsWith('/') || path.split('/').some(part => part === '..' || part === '')) {
    throw new Error(`Unsafe output path "${path}"`);
  }
}

/**
 * Writes every file under `<out>.staging` on the same filesystem, then swaps it in with renames.
 * Any error before the swap deletes the staging directory and leaves the previous output as it was.
 */
export async function writeStaged(outDir: string, files: readonly OutputFile[]): Promise<WrittenFile[]> {
  const out = resolve(outDir);
  const staging = stagingDirFor(out);
  const previous = previousDirFor(out);
  await cleanStale(out);
  const written = describeFiles(files);

  try {
    await mkdir(staging, { recursive: true });
    for (const file of files) {
      assertSafePath(file.path);
      const target = join(staging, file.path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, file.content, 'utf-8');
    }
  } catch (err) {
    await rm(staging, { recursive: true, force: true });
    throw err;
  }

  let hadPrevious = true;
  try {
    await rename(out, previous);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      await rm(staging, { recursive: true, force: true });
      throw err;
    }
    hadPrevious = false;
  }
  try {
    await rename(staging, out);
  } catch (err) {
    if (hadPrevious) await rename(previous, out);
    await rm(staging, { recursive: true, force: true });
    throw err;
  }
  if (hadPrevious) await rm(previous, { recursive: true, force: true });
  return written;
}

/** Serializes a collection the way every data file is written today: two-space JSON, no trailing newline. */
export const serializeJson = (data: unknown): string => JSON.stringify(data, null, 2);
