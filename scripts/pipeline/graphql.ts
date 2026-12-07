import { SourceCache } from './cache';
import { sha256 } from './hash';

export const POKEAPI_GQL = 'https://graphql.pokeapi.co/v1beta2';
export const USER_AGENT = 'pkdex-data-build';

export class HttpStatusError extends Error {
  constructor(readonly status: number, statusText: string, readonly retryAfterMs?: number) {
    super(`PokeAPI GraphQL error: ${status} ${statusText}`);
    this.name = 'HttpStatusError';
  }
}

export interface GraphqlClientOptions {
  endpoint?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
  /** Retries after the first attempt, so `retries: 3` allows four attempts. */
  retries?: number;
  backoffMs?: number;
  maxBackoffMs?: number;
  sleep?: (ms: number) => Promise<void>;
  userAgent?: string;
}

const isRetryableStatus = (status: number): boolean => status === 429 || status >= 500;

const defaultSleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

const parseRetryAfter = (header: string | null): number | undefined => {
  if (!header) return undefined;
  const seconds = Number(header);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : undefined;
};

/**
 * The one GraphQL wrapper every PokeAPI query goes through: a per-request timeout, a fixed number
 * of retries with exponential backoff on 429, 5xx and network errors, and a generic User-Agent.
 * GraphQL-level errors and other 4xx statuses fail at once. Resolves to the raw response body.
 */
export function createGraphqlClient(opts: GraphqlClientOptions = {}) {
  const endpoint = opts.endpoint ?? POKEAPI_GQL;
  const doFetch = opts.fetch ?? fetch;
  const timeoutMs = opts.timeoutMs ?? 120_000;
  const retries = opts.retries ?? 3;
  const backoffMs = opts.backoffMs ?? 1_000;
  const maxBackoffMs = opts.maxBackoffMs ?? 30_000;
  const sleep = opts.sleep ?? defaultSleep;
  const userAgent = opts.userAgent ?? USER_AGENT;

  async function attempt(url: string, init: RequestInit): Promise<string> {
    const res = await doFetch(url, {
      ...init,
      headers: { 'User-Agent': userAgent, ...(init.headers as Record<string, string> | undefined) },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      throw new HttpStatusError(res.status, res.statusText, parseRetryAfter(res.headers.get('retry-after')));
    }
    return res.text();
  }

  async function withRetries(url: string, init: RequestInit): Promise<string> {
    let lastError: unknown;
    for (let tryNo = 0; tryNo <= retries; tryNo++) {
      try {
        return await attempt(url, init);
      } catch (err) {
        lastError = err;
        const retryable = err instanceof HttpStatusError ? isRetryableStatus(err.status) : true;
        if (!retryable || tryNo === retries) break;
        const wait = err instanceof HttpStatusError && err.retryAfterMs !== undefined
          ? err.retryAfterMs
          : backoffMs * 2 ** tryNo;
        await sleep(Math.min(wait, maxBackoffMs));
      }
    }
    const reason = lastError instanceof Error ? lastError.message : String(lastError);
    throw new Error(`PokeAPI request failed after ${retries + 1} attempts: ${reason}`, { cause: lastError });
  }

  /** Raw response body of one GraphQL query, retried as described above. */
  const request = (query: string, variables?: Record<string, unknown>): Promise<string> =>
    withRetries(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });

  /** Raw body of a plain GET (the REST `meta` endpoint), with the same timeout and retries. */
  const get = (url: string): Promise<string> => withRetries(url, { method: 'GET' });

  return { request, get };
}

export type GraphqlClient = ReturnType<typeof createGraphqlClient>;

export function parseGraphqlBody<T>(body: string): T {
  const json = JSON.parse(body) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length) {
    throw new Error(`PokeAPI GraphQL errors:\n${json.errors.map(e => e.message).join('\n')}`);
  }
  if (!json.data) throw new Error('PokeAPI returned no data');
  return json.data;
}

/** Runs a query and rejects a body with GraphQL errors, so the cache never stores one. */
const requestChecked = async (client: GraphqlClient, query: string, variables?: Record<string, unknown>): Promise<string> => {
  const body = await client.request(query, variables);
  parseGraphqlBody(body);
  return body;
};

export interface PagedQuery {
  /** Cache label, also the source manifest key. File-name safe. */
  id: string;
  /** Root table name, e.g. `pokemonmove`. */
  table: string;
  /** Fields to select besides `id`. */
  selection: string;
  pageSize?: number;
  /** A GraphQL `where` argument that narrows the table, such as `{ id: { _gt: 10000 } }`. */
  where?: string;
}

export interface PagedResult<T> {
  rows: T[];
  /** Aggregate count read from the server. */
  count: number;
  /** Latest `fetchedAt` over the entries behind the rows. */
  fetchedAt: string;
  contentHash: string;
}

export const DEFAULT_PAGE_SIZE = 50_000;

/**
 * Fetches every row of a PokeAPI GraphQL table through the cache. Pages with `order_by: {id: asc}`
 * plus `limit`/`offset` to get past the server's silent 100,000-row cap, reads
 * `<table>_aggregate.count`, and throws if the fetched total differs from it or if ids are not
 * strictly increasing. Each page is one cache entry, so a fetch that dies midway resumes where it
 * stopped. Costs `ceil(count / pageSize) + 1` calls against the 100 calls/hour/IP limit.
 */
export async function fetchPaged<T extends { id: number }>(
  client: GraphqlClient,
  cache: SourceCache,
  source: string,
  spec: PagedQuery,
): Promise<PagedResult<T>> {
  const pageSize = spec.pageSize ?? DEFAULT_PAGE_SIZE;
  const label = spec.id;
  let fetchedAt = '';
  const track = (at: string) => { if (at > fetchedAt) fetchedAt = at; };

  const narrowed = spec.where ? `where: ${spec.where}` : '';
  const countQuery = `query Count { agg: ${spec.table}_aggregate${narrowed && `(${narrowed})`} { aggregate { count } } }`;
  const countEntry = await cache.get(source, `${label}-count`, countQuery, null, () => requestChecked(client, countQuery));
  track(countEntry.fetchedAt);
  const expected = parseGraphqlBody<{ agg: { aggregate: { count: number } } }>(countEntry.body).agg.aggregate.count;

  const pageQuery = `
    query Page($limit: Int!, $offset: Int!) {
      rows: ${spec.table}(order_by: { id: asc }, limit: $limit, offset: $offset${narrowed && `, ${narrowed}`}) {
        id
        ${spec.selection}
      }
    }
  `;

  const rows: T[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const variables = { limit: pageSize, offset };
    const entry = await cache.get(source, `${label}-page`, pageQuery, variables, () => requestChecked(client, pageQuery, variables));
    track(entry.fetchedAt);
    const page = parseGraphqlBody<{ rows: T[] }>(entry.body).rows;
    for (const row of page) rows.push(row);
    if (page.length < pageSize) break;
  }

  if (rows.length !== expected) {
    throw new Error(`${spec.table}: fetched ${rows.length} rows but aggregate count is ${expected}`);
  }
  for (let i = 1; i < rows.length; i++) {
    if (rows[i]!.id <= rows[i - 1]!.id) {
      throw new Error(`${spec.table}: ids not strictly increasing at index ${i} (${rows[i - 1]!.id} then ${rows[i]!.id})`);
    }
  }

  return { rows, count: expected, fetchedAt, contentHash: sha256(JSON.stringify(rows)) };
}
