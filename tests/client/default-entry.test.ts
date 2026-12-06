import { afterEach, describe, expect, test } from 'bun:test';
import { PACKAGE_VERSION } from '../../src/generated/version.ts';
import { createDex } from '../../src/index.ts';
import { PkdexError } from '../../src/errors.ts';
import { fixtureReader } from './fixture.ts';

const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });

const base = `https://cdn.jsdelivr.net/npm/pkdex@${PACKAGE_VERSION}/data/`;

function mockFetch(status?: (path: string) => number | undefined) {
  const reader = fixtureReader();
  const urls: string[] = [];
  globalThis.fetch = (async (input: Request | string | URL) => {
    const url = String(input);
    urls.push(url);
    const path = url.slice(base.length);
    const forced = status?.(path);
    if (forced !== undefined) return new Response('', { status: forced });
    const text = await reader.read(path);
    return text === undefined ? new Response('', { status: 404 }) : new Response(text, { status: 200 });
  }) as typeof fetch;
  return urls;
}

describe('default entry', () => {
  test('creating a client does no I/O', () => {
    const urls = mockFetch();
    createDex();
    expect(urls).toEqual([]);
  });
  test('reads from jsDelivr pinned to the exact package version', async () => {
    const urls = mockFetch();
    const dex = createDex();
    expect((await dex.species.get('pikachu'))?.id).toBe('pikachu');
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every(u => u.startsWith(base))).toBe(true);
    expect(urls).toContain(`${base}meta.json`);
    expect(base).toMatch(/^https:\/\/cdn\.jsdelivr\.net\/npm\/pkdex@\d+\.\d+\.\d+[^/]*\/data\/$/);
  });
  test('a 404 is a missing record, any other failure is load-failed', async () => {
    mockFetch();
    expect(await createDex().species.get('nonexistent')).toBeUndefined();
    mockFetch(path => (path.startsWith('species/') ? 503 : undefined));
    try { await createDex().species.get('pikachu'); throw new Error('no throw'); } catch (e) { expect((e as PkdexError).code).toBe('load-failed'); }
  });
  test('a dataSource option overrides the jsDelivr base', async () => {
    const urls = mockFetch();
    const mirror = 'https://mirror.example/pkdex/';
    globalThis.fetch = (async (input: Request | string | URL) => { urls.push(String(input)); return new Response('', { status: 404 }); }) as typeof fetch;
    await createDex({ dataSource: mirror }).species.get('pikachu').catch(() => undefined);
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every(u => u.startsWith(mirror))).toBe(true);
  });
});
