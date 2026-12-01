import { afterEach, describe, expect, test } from 'bun:test';
import { gqlPaged } from '../scripts/utils/pokeapi.ts';

const realFetch = globalThis.fetch;

interface Call { query: string; variables?: { limit: number; offset: number } }

function stubServer(ids: number[], opts: { count?: number; cap?: number } = {}): Call[] {
  const calls: Call[] = [];
  const cap = opts.cap ?? Infinity;
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    const body = JSON.parse(init.body) as Call;
    calls.push(body);
    let data: unknown;
    if (body.query.includes('_aggregate')) {
      data = { agg: { aggregate: { count: opts.count ?? ids.length } } };
    } else {
      const { limit, offset } = body.variables!;
      data = { rows: ids.slice(offset, offset + Math.min(limit, cap)).map(id => ({ id })) };
    }
    return new Response(JSON.stringify({ data }), { status: 200 });
  }) as unknown as typeof fetch;
  return calls;
}

afterEach(() => { globalThis.fetch = realFetch; });

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe('gqlPaged', () => {
  test('pages with order_by id asc until a short page and returns every row', async () => {
    const calls = stubServer(range(25));
    const rows = await gqlPaged<{ id: number }>('pokemonmove', '', { pageSize: 10 });
    expect(rows.map(r => r.id)).toEqual(range(25));
    const pages = calls.filter(c => !c.query.includes('_aggregate'));
    expect(pages.map(c => c.variables!.offset)).toEqual([0, 10, 20]);
    expect(pages[0]!.query).toContain('order_by: { id: asc }');
  });

  test('stops after an empty page when the total is a multiple of the page size', async () => {
    const calls = stubServer(range(20));
    const rows = await gqlPaged<{ id: number }>('pokemonmove', '', { pageSize: 10 });
    expect(rows).toHaveLength(20);
    expect(calls.filter(c => !c.query.includes('_aggregate'))).toHaveLength(3);
  });

  test('throws when the fetched total differs from the aggregate count', async () => {
    stubServer(range(25), { count: 30 });
    await expect(gqlPaged('pokemonmove', '', { pageSize: 10 })).rejects.toThrow(/25 rows.*30/);
  });

  test('throws when the server silently caps a page below the page size', async () => {
    stubServer(range(25), { cap: 7 });
    await expect(gqlPaged('pokemonmove', '', { pageSize: 10 })).rejects.toThrow(/7 rows.*25/);
  });

  test('throws when ids are not strictly increasing', async () => {
    stubServer([1, 2, 3, 3, 5]);
    await expect(gqlPaged('pokemonmove', '', { pageSize: 10 })).rejects.toThrow(/not strictly increasing/);
  });
});
