import { describe, expect, test } from 'bun:test';
import { OfflineMissError, SourceCache } from '../../scripts/pipeline/cache';
import { cleanupTempDirs, tempDir } from './helpers';

cleanupTempDirs();

const fixedNow = () => new Date('2026-03-04T05:06:07.000Z');

function counter(body = '{"data":1}') {
  let calls = 0;
  return { fetcher: async () => { calls++; return body; }, get calls() { return calls; } };
}

describe('SourceCache', () => {
  test('default mode fetches a missing entry once and reads it after', async () => {
    const cache = new SourceCache({ dir: await tempDir(), now: fixedNow });
    const c = counter();
    const first = await cache.get('pokeapi', 'moves', 'query A', null, c.fetcher);
    const second = await cache.get('pokeapi', 'moves', 'query A', null, c.fetcher);
    expect(c.calls).toBe(1);
    expect(second).toEqual(first);
    expect(first.fetchedAt).toBe('2026-03-04T05:06:07.000Z');
    expect(cache.stats).toEqual({ hits: 1, fetched: 1 });
  });

  test('the key depends on the query text and the variables', async () => {
    const cache = new SourceCache({ dir: await tempDir() });
    const c = counter();
    await cache.get('pokeapi', 'q', 'query A', { offset: 0 }, c.fetcher);
    await cache.get('pokeapi', 'q', 'query A', { offset: 10 }, c.fetcher);
    await cache.get('pokeapi', 'q', 'query B', { offset: 0 }, c.fetcher);
    expect(c.calls).toBe(3);
    expect(SourceCache.keyFor('a', { x: 1 })).toBe(SourceCache.keyFor('a', { x: 1 }));
    expect(SourceCache.keyFor('a', { x: 1 })).not.toBe(SourceCache.keyFor('a', { x: 2 }));
  });

  test('a new instance on the same directory sees earlier entries', async () => {
    const dir = await tempDir();
    await new SourceCache({ dir }).get('pokeapi', 'q', 'A', null, async () => 'body');
    const c = counter();
    const entry = await new SourceCache({ dir }).get('pokeapi', 'q', 'A', null, c.fetcher);
    expect(c.calls).toBe(0);
    expect(entry.body).toBe('body');
  });

  test('refresh fetches again, once per key per run', async () => {
    const dir = await tempDir();
    await new SourceCache({ dir }).get('pokeapi', 'q', 'A', null, async () => 'old');
    const cache = new SourceCache({ dir, mode: 'refresh' });
    const c = counter('new');
    expect((await cache.get('pokeapi', 'q', 'A', null, c.fetcher)).body).toBe('new');
    expect((await cache.get('pokeapi', 'q', 'A', null, c.fetcher)).body).toBe('new');
    expect(c.calls).toBe(1);
  });

  test('refresh with a source list refetches only those sources', async () => {
    const dir = await tempDir();
    const seed = new SourceCache({ dir });
    await seed.get('pokeapi', 'q', 'A', null, async () => 'old-api');
    await seed.get('sprites', 'tree', 'B', null, async () => 'old-tree');
    const cache = new SourceCache({ dir, mode: 'refresh', refreshSources: new Set(['sprites']) });
    expect((await cache.get('pokeapi', 'q', 'A', null, async () => 'new-api')).body).toBe('old-api');
    expect((await cache.get('sprites', 'tree', 'B', null, async () => 'new-tree')).body).toBe('new-tree');
  });

  test('offline fails at the first missing entry and never fetches', async () => {
    const dir = await tempDir();
    await new SourceCache({ dir }).get('pokeapi', 'q', 'A', null, async () => 'body');
    const cache = new SourceCache({ dir, mode: 'offline' });
    const c = counter();
    expect((await cache.get('pokeapi', 'q', 'A', null, c.fetcher)).body).toBe('body');
    await expect(cache.get('pokeapi', 'q', 'B', null, c.fetcher)).rejects.toBeInstanceOf(OfflineMissError);
    expect(c.calls).toBe(0);
  });

  test('a failed fetch leaves nothing in the cache', async () => {
    const cache = new SourceCache({ dir: await tempDir() });
    await expect(cache.get('pokeapi', 'q', 'A', null, async () => { throw new Error('boom'); })).rejects.toThrow('boom');
    expect(await cache.read('pokeapi', 'q', SourceCache.keyFor('A', null))).toBeNull();
  });

  test('clear removes every entry', async () => {
    const cache = new SourceCache({ dir: await tempDir() });
    await cache.get('pokeapi', 'q', 'A', null, async () => 'x');
    await cache.clear();
    expect(await cache.read('pokeapi', 'q', SourceCache.keyFor('A', null))).toBeNull();
  });
});
