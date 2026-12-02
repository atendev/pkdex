import { describe, expect, test } from 'bun:test';
import { SourceCache } from '../../scripts/pipeline/cache';
import { createGraphqlClient, fetchPaged, HttpStatusError, parseGraphqlBody, USER_AGENT } from '../../scripts/pipeline/graphql';
import { cleanupTempDirs, fakeGraphql, range, tempDir } from './helpers';

cleanupTempDirs();

const ok = (body = '{"data":{}}') => new Response(body, { status: 200 });

function sequence(...responses: (Response | Error)[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  let i = 0;
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const next = responses[Math.min(i++, responses.length - 1)]!;
    if (next instanceof Error) throw next;
    return next.clone();
  }) as unknown as typeof fetch;
  return { fetch: fetchImpl, calls };
}

describe('graphql client', () => {
  test('retries 5xx with exponential backoff, then succeeds', async () => {
    const waits: number[] = [];
    const seq = sequence(new Response('', { status: 503 }), new Response('', { status: 502 }), ok('{"data":{"a":1}}'));
    const client = createGraphqlClient({ fetch: seq.fetch, sleep: async ms => { waits.push(ms); }, backoffMs: 100 });
    expect(await client.request('query { a }')).toBe('{"data":{"a":1}}');
    expect(seq.calls).toHaveLength(3);
    expect(waits).toEqual([100, 200]);
  });

  test('honours Retry-After on 429', async () => {
    const waits: number[] = [];
    const seq = sequence(new Response('', { status: 429, headers: { 'retry-after': '2' } }), ok());
    const client = createGraphqlClient({ fetch: seq.fetch, sleep: async ms => { waits.push(ms); } });
    await client.request('q');
    expect(waits).toEqual([2000]);
  });

  test('retries network errors', async () => {
    const seq = sequence(new TypeError('socket hang up'), ok());
    const client = createGraphqlClient({ fetch: seq.fetch, sleep: async () => {} });
    await client.request('q');
    expect(seq.calls).toHaveLength(2);
  });

  test('fails at once on a 4xx other than 429', async () => {
    const seq = sequence(new Response('', { status: 400 }));
    const client = createGraphqlClient({ fetch: seq.fetch, sleep: async () => {} });
    await expect(client.request('q')).rejects.toThrow(/400/);
    expect(seq.calls).toHaveLength(1);
  });

  test('exhausted retries fail with the attempt count', async () => {
    const seq = sequence(new Response('', { status: 500 }));
    const client = createGraphqlClient({ fetch: seq.fetch, sleep: async () => {}, retries: 2 });
    const err = await client.request('q').catch(e => e as Error);
    expect((err as Error).message).toMatch(/after 3 attempts/);
    expect(((err as Error).cause as HttpStatusError).status).toBe(500);
    expect(seq.calls).toHaveLength(3);
  });

  test('times out a request that never answers', async () => {
    const hang = ((_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
      })) as unknown as typeof fetch;
    const client = createGraphqlClient({ fetch: hang, timeoutMs: 20, retries: 1, sleep: async () => {} });
    await expect(client.request('q')).rejects.toThrow(/after 2 attempts/);
  });

  test('sends the generic User-Agent and a JSON body', async () => {
    const seq = sequence(ok());
    await createGraphqlClient({ fetch: seq.fetch }).request('query { a }', { limit: 1 });
    const headers = seq.calls[0]!.init.headers as Record<string, string>;
    expect(headers['User-Agent']).toBe(USER_AGENT);
    expect(JSON.parse(seq.calls[0]!.init.body as string)).toEqual({ query: 'query { a }', variables: { limit: 1 } });
  });

  test('parseGraphqlBody throws on GraphQL errors', () => {
    expect(() => parseGraphqlBody('{"errors":[{"message":"bad field"}]}')).toThrow(/bad field/);
    expect(() => parseGraphqlBody('{}')).toThrow(/no data/);
  });
});

describe('fetchPaged', () => {
  const spec = { id: 'moves', table: 'pokemonmove', selection: 'name', pageSize: 10 };

  async function setup(server: ReturnType<typeof fakeGraphql>, mode: 'default' | 'refresh' | 'offline' = 'default') {
    const cache = new SourceCache({ dir: await tempDir(), mode });
    const client = createGraphqlClient({ fetch: server.fetch, sleep: async () => {} });
    return { cache, client };
  }

  test('pages with order_by id asc until a short page and returns every row', async () => {
    const server = fakeGraphql(range(25));
    const { cache, client } = await setup(server);
    const result = await fetchPaged(client, cache, 'pokeapi', spec);
    expect(result.rows.map(r => r.id)).toEqual(range(25).map(r => r.id));
    expect(result.count).toBe(25);
    const pages = server.calls.filter(c => !c.query.includes('_aggregate'));
    expect(pages.map(c => c.variables!.offset)).toEqual([0, 10, 20]);
    expect(pages[0]!.query).toContain('order_by: { id: asc }');
  });

  test('an empty last page ends the loop when the total is a multiple of the page size', async () => {
    const server = fakeGraphql(range(20));
    const { cache, client } = await setup(server);
    expect((await fetchPaged(client, cache, 'pokeapi', spec)).rows).toHaveLength(20);
    expect(server.calls.filter(c => !c.query.includes('_aggregate'))).toHaveLength(3);
  });

  test('throws when the fetched total differs from the aggregate count', async () => {
    const { cache, client } = await setup(fakeGraphql(range(25), { count: 30 }));
    await expect(fetchPaged(client, cache, 'pokeapi', spec)).rejects.toThrow(/25 rows.*30/);
  });

  test('a silently capped server fails the count check', async () => {
    const { cache, client } = await setup(fakeGraphql(range(25), { cap: 5 }));
    await expect(fetchPaged(client, cache, 'pokeapi', spec)).rejects.toThrow(/rows but aggregate count/);
  });

  test('throws when ids are not strictly increasing', async () => {
    const rows = [{ id: 1 }, { id: 3 }, { id: 2 }];
    const { cache, client } = await setup(fakeGraphql(rows));
    await expect(fetchPaged(client, cache, 'pokeapi', spec)).rejects.toThrow(/not strictly increasing/);
  });

  test('a second run reads the cache and makes no calls, with the same content hash', async () => {
    const server = fakeGraphql(range(25));
    const { cache, client } = await setup(server);
    const first = await fetchPaged(client, cache, 'pokeapi', spec);
    const callsAfterFirst = server.calls.length;
    const second = await fetchPaged(client, cache, 'pokeapi', spec);
    expect(server.calls).toHaveLength(callsAfterFirst);
    expect(second.contentHash).toBe(first.contentHash);
    expect(second.fetchedAt).toBe(first.fetchedAt);
  });
  test('a 200 response with GraphQL errors is not cached', async () => {
    let fail = true;
    const good = fakeGraphql(range(3));
    const fetchImpl = (async (url: string, init: { body: string }) =>
      fail ? new Response(JSON.stringify({ errors: [{ message: 'transient' }] }), { status: 200 }) : good.fetch(url, init as never)) as unknown as typeof fetch;
    const cache = new SourceCache({ dir: await tempDir(), mode: 'default' });
    const client = createGraphqlClient({ fetch: fetchImpl, sleep: async () => {} });
    await expect(fetchPaged(client, cache, 'pokeapi', spec)).rejects.toThrow('GraphQL errors');
    fail = false;
    const result = await fetchPaged(client, cache, 'pokeapi', spec);
    expect(result.rows).toHaveLength(3);
  });
});
