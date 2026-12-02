import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { sha256 } from './hash';

export type CacheMode = 'default' | 'refresh' | 'offline';

export interface CacheEntry {
  /** ISO timestamp of the network fetch that produced the entry. */
  fetchedAt: string;
  /** Raw response body, byte for byte. */
  body: string;
}

export class OfflineMissError extends Error {
  constructor(readonly source: string, readonly query: string, readonly key: string) {
    super(`--offline: no cached response for ${source}/${query} (${key}). Run a build without --offline to fetch it.`);
    this.name = 'OfflineMissError';
  }
}

export interface SourceCacheOptions {
  dir: string;
  mode?: CacheMode;
  /** With `refresh`, limits refetching to these sources. Empty or undefined means every source. */
  refreshSources?: ReadonlySet<string>;
  now?: () => Date;
}

/**
 * Gitignored cache of raw source responses, keyed by source, query and a hash of the variables.
 * The default mode fetches only missing entries, `refresh` fetches again (once per key per run)
 * and `offline` fails at the first missing entry.
 */
export class SourceCache {
  readonly dir: string;
  readonly mode: CacheMode;
  private readonly refreshSources: ReadonlySet<string>;
  private readonly now: () => Date;
  private readonly refreshedThisRun = new Set<string>();
  /** Counters for the build report. */
  readonly stats = { hits: 0, fetched: 0 };

  constructor(opts: SourceCacheOptions) {
    this.dir = opts.dir;
    this.mode = opts.mode ?? 'default';
    this.refreshSources = opts.refreshSources ?? new Set();
    this.now = opts.now ?? (() => new Date());
  }

  static keyFor(query: string, variables: unknown): string {
    return sha256(JSON.stringify([query, variables ?? null])).slice(0, 16);
  }

  pathFor(source: string, query: string, key: string): string {
    return join(this.dir, source, `${query}-${key}.json`);
  }

  private shouldRefresh(source: string): boolean {
    return this.mode === 'refresh' && (this.refreshSources.size === 0 || this.refreshSources.has(source));
  }

  async read(source: string, query: string, key: string): Promise<CacheEntry | null> {
    try {
      return JSON.parse(await readFile(this.pathFor(source, query, key), 'utf-8')) as CacheEntry;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw err;
    }
  }

  async write(source: string, query: string, key: string, entry: CacheEntry): Promise<void> {
    const path = this.pathFor(source, query, key);
    await mkdir(dirname(path), { recursive: true });
    const tmp = `${path}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(entry), 'utf-8');
    await rename(tmp, path);
  }

  /**
   * Returns the cached entry for (source, query, variables) or fetches it with `fetcher`.
   * `query` is a stable file-name-safe label, `queryText` the exact query string whose hash,
   * together with the variables, forms the key.
   */
  async get(
    source: string,
    query: string,
    queryText: string,
    variables: unknown,
    fetcher: () => Promise<string>,
  ): Promise<CacheEntry> {
    const key = SourceCache.keyFor(queryText, variables);
    const id = `${source}/${query}/${key}`;
    const mustRefetch = this.shouldRefresh(source) && !this.refreshedThisRun.has(id);

    if (!mustRefetch) {
      const hit = await this.read(source, query, key);
      if (hit) {
        this.stats.hits++;
        return hit;
      }
      if (this.mode === 'offline') throw new OfflineMissError(source, query, key);
    }

    const body = await fetcher();
    const entry: CacheEntry = { fetchedAt: this.now().toISOString(), body };
    await this.write(source, query, key, entry);
    this.refreshedThisRun.add(id);
    this.stats.fetched++;
    return entry;
  }

  async clear(): Promise<void> {
    await rm(this.dir, { recursive: true, force: true });
  }
}
