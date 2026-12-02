import { PkdexError } from './errors.js';
import { SCHEMA_VERSION } from './generated/version.js';
import type { Meta } from './records.js';
import type { DataReader } from './source.js';

export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/** Rejects with the signal's reason on abort. The underlying promise keeps running for any other waiter. */
export function raceAbort<T>(promise: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
  if (signal === undefined) return promise;
  if (signal.aborted) return Promise.reject(signal.reason);
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      v => { signal.removeEventListener('abort', onAbort); resolve(v); },
      e => { signal.removeEventListener('abort', onAbort); reject(e); },
    );
  });
}

/**
 * Reads, parses, freezes and caches data-tree files. Concurrent loads of one path share one read, a failed load
 * is never cached, and the first read of any data file checks `meta.json` (spec 14.8).
 */
export class Loader {
  private parsed = new Map<string, unknown>();
  private inflight = new Map<string, Promise<unknown>>();
  private metaPromise: Promise<Meta> | undefined;
  private generation = 0;

  constructor(private readonly reader: DataReader, private readonly cache: boolean) {}

  clear(): void {
    this.generation += 1;
    this.parsed.clear();
    this.inflight.clear();
    this.metaPromise = undefined;
  }

  private load(path: string): Promise<unknown> {
    if (this.parsed.has(path)) return Promise.resolve(this.parsed.get(path));
    const running = this.inflight.get(path);
    if (running) return running;
    const generation = this.generation;
    const promise = (async () => {
      let text: string | undefined;
      try {
        text = await this.reader.read(path);
      } catch (cause) {
        if (cause instanceof PkdexError) throw cause;
        throw new PkdexError('load-failed', `could not read ${path}`, { path, cause });
      }
      if (text === undefined) {
        if (this.cache && generation === this.generation) this.parsed.set(path, undefined);
        return undefined;
      }
      let value: unknown;
      try {
        value = JSON.parse(text);
      } catch (cause) {
        throw new PkdexError('bad-data', `${path} is not valid JSON`, { path, cause });
      }
      deepFreeze(value);
      if (this.cache && generation === this.generation) this.parsed.set(path, value);
      return value;
    })();
    this.inflight.set(path, promise);
    const forget = () => { if (this.inflight.get(path) === promise) this.inflight.delete(path); };
    promise.then(forget, forget);
    return promise;
  }

  meta(signal?: AbortSignal): Promise<Meta> {
    if (!this.metaPromise) {
      const promise = (async () => {
        const value = (await this.load('meta.json')) as Meta | undefined;
        if (value === undefined) throw new PkdexError('load-failed', 'meta.json is missing from the data source', { path: 'meta.json' });
        if (typeof value !== 'object' || value === null || typeof value.schemaVersion !== 'number') throw new PkdexError('bad-data', 'meta.json has no numeric schemaVersion', { path: 'meta.json' });
        if (value.schemaVersion !== SCHEMA_VERSION) {
          throw new PkdexError('schema-mismatch', `this client reads schemaVersion ${SCHEMA_VERSION}, the data source has ${value.schemaVersion}`, { path: 'meta.json' });
        }
        return value;
      })();
      this.metaPromise = promise;
      promise.catch((e: unknown) => { if (!(e instanceof PkdexError && e.code === 'schema-mismatch') && this.metaPromise === promise) this.metaPromise = undefined; });
    }
    return raceAbort(this.metaPromise, signal);
  }

  /** The parsed file, or `undefined` when the source says the file is missing. */
  async maybe<T>(path: string, signal?: AbortSignal): Promise<T | undefined> {
    signal?.throwIfAborted();
    await this.meta(signal);
    return (await raceAbort(this.load(path), signal)) as T | undefined;
  }

  /** The parsed file. A file that a lookup promised and the source lacks is `load-failed`. */
  async need<T>(path: string, signal?: AbortSignal): Promise<T> {
    const value = await this.maybe<T>(path, signal);
    if (value === undefined) throw new PkdexError('load-failed', `${path} is missing from the data source`, { path });
    return value;
  }
}
