import type { SourceCache } from './cache';

export interface Fetched<V> {
  value: V;
  /** ISO timestamp of the newest network fetch behind the value. */
  fetchedAt: string;
}

/** Everything the build knows about one fetched source. A source is one upstream under one key of the source manifest. */
export interface SourceAdapter<V, R, N extends string = string, S extends string = string> {
  /** The `--refresh` name, which is also the source's cache folder. */
  refresh: N;
  /** The name a step lists in `inputs`. */
  seed: S;
  /** File name under `tests/fixtures/pipeline`. The adapter never reads it. */
  fixture: string;
  fetch(cache: SourceCache): Promise<Fetched<V>>;
  /** Throws on an unsound value. The build runs it on fetched and fake values alike. */
  check(value: V): void;
  /** The source's entry in the source manifest. */
  record(fetched: Fetched<V>): R;
}

export const sourceAdapter = <V, R, const N extends string, const S extends string>(adapter: SourceAdapter<V, R, N, S>) => adapter;

export const dateOf = (iso: string): string => iso.slice(0, 10);

export const sortKeys = <T>(record: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** The manifest entry of a repository read at a pinned commit under a licence file, with that file's hash kept apart from the files read. */
export function licensedRecord({ value, fetchedAt }: Fetched<{ repo: string; commit: string; files: Record<string, string> }>, spdx: string, file: string) {
  return {
    repo: value.repo,
    commit: value.commit,
    fetched: dateOf(fetchedAt),
    license: { spdx, file, sha256: value.files[file]! },
    files: sortKeys(Object.fromEntries(Object.entries(value.files).filter(([name]) => name !== file))),
  };
}
