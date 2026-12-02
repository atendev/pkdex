import { badArgument, PkdexError } from './errors.js';
import { raceAbort, Loader } from './loader.js';

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** An ID is never all digits or hyphens (spec 5.1). */
export const isId = (value: unknown): value is string => typeof value === 'string' && ID_PATTERN.test(value) && !/^[0-9-]+$/.test(value);

export interface IndexData<Row> {
  rows: readonly Row[];
  byId: ReadonlyMap<string, Row>;
}

/** What every namespace module shares: the loader, memoised derived data, and ID resolution. */
export interface Core {
  loader: Loader;
  /** Memoises derived data until `clearCache`. With `cache: false` it recomputes. Failed makes are not kept. */
  memo<T>(key: string, make: () => Promise<T>): Promise<T>;
  /** Runs `make` without the caller's signal, because the result is shared, then races the caller's abort. */
  shared<T>(signal: AbortSignal | undefined, key: string, make: () => Promise<T>): Promise<T>;
  index<Row extends { id: string }>(dir: string, signal?: AbortSignal): Promise<IndexData<Row>>;
  /** `renames.json`, loaded on the first call. A source without the file has no renames. */
  renames(signal?: AbortSignal): Promise<Readonly<Record<string, Readonly<Record<string, string>>>>>;
  /** The current ID for `id` in the index of `dir`: exact match, else one hop through `renames.json`. */
  resolveId(ns: string, dir: string, id: string, signal?: AbortSignal): Promise<string | undefined>;
  spriteBase: string | undefined;
  clear(): void;
}

export function createCore(loader: Loader, cache: boolean, spriteBase: string | undefined): Core {
  let memos = new Map<string, Promise<unknown>>();

  const memo = <T>(key: string, make: () => Promise<T>): Promise<T> => {
    if (!cache) return make();
    const kept = memos.get(key) as Promise<T> | undefined;
    if (kept) return kept;
    const table = memos;
    const promise = make();
    table.set(key, promise);
    promise.catch(() => { if (table.get(key) === promise) table.delete(key); });
    return promise;
  };

  const shared = <T>(signal: AbortSignal | undefined, key: string, make: () => Promise<T>) => {
    signal?.throwIfAborted();
    return raceAbort(memo(key, make), signal);
  };

  const core: Core = {
    loader,
    memo,
    shared,
    spriteBase,
    index<Row extends { id: string }>(dir: string, signal?: AbortSignal) {
      return shared<IndexData<Row>>(signal, `index:${dir}`, async () => {
        const path = `${dir}/index.json`;
        const rows = await loader.need<Row[]>(path);
        if (!Array.isArray(rows)) throw new PkdexError('bad-data', `${path} is not a list`, { path });
        return { rows, byId: new Map(rows.map(r => [r.id, r])) };
      });
    },
    renames(signal) {
      return shared(signal, 'renames', async () => (await loader.maybe<Record<string, Record<string, string>>>('renames.json')) ?? {});
    },
    async resolveId(ns, dir, id, signal) {
      if (typeof id !== 'string') throw badArgument(`${ns}: an ID must be a string`);
      if (!isId(id)) return undefined;
      const { byId } = await core.index(dir, signal);
      if (byId.has(id)) return id;
      const target = Object.hasOwn((await core.renames(signal))[ns] ?? {}, id) ? (await core.renames(signal))[ns]![id] : undefined;
      return target !== undefined && byId.has(target) ? target : undefined;
    },
    clear() {
      memos = new Map();
      loader.clear();
    },
  };
  return core;
}
