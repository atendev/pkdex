import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { sha256 } from '../../scripts/pipeline/hash';
import { describe, expect, test } from 'bun:test';
import { fetchShowdownSource, SHOWDOWN_COMMIT } from '../../scripts/history/showdownSource';
import { SourceCache } from '../../scripts/pipeline/cache';
import { cleanupTempDirs, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const mod = { commit: SHOWDOWN_COMMIT, files: { 'pokedex.ts': 'export const Pokedex = {};' } };

describe('fetchShowdownSource', () => {
  test('fetches once and then reads the cache', async () => {
    const dir = await tempDir();
    let calls = 0;
    const fetchShowdownMod = async () => { calls++; return mod; };
    await fetchShowdownSource({ cache: new SourceCache({ dir }), fetchShowdownMod });
    const again = await fetchShowdownSource({ cache: new SourceCache({ dir, mode: 'offline' }), fetchShowdownMod });
    expect(again.value).toEqual(mod);
    expect(calls).toBe(1);
  });

  test('refuses another commit or an empty mod', async () => {
    for (const bad of [{ ...mod, commit: 'x' }, { ...mod, files: {} }]) {
      const cache = new SourceCache({ dir: await tempDir() });
      expect(fetchShowdownSource({ cache, fetchShowdownMod: async () => bad })).rejects.toThrow('showdown');
    }
  });
});

test('the source manifest hashes the mod files and dates the Champions mod', () => {
  const fetched = { paged: {}, showdown: { value: { commit: 'abc', files: { 'b.ts': 'b', 'a.ts': 'a' } }, fetchedAt: '2026-12-05T00:00:00.000Z' } };
  const manifest = buildSourceManifest({ '@pkmn/mods': '0.10.15' }, fetched);
  expect(manifest.showdown).toMatchObject({ commit: 'abc', fetched: '2026-12-05', files: { 'a.ts': sha256('a'), 'b.ts': sha256('b') } });
  expect(manifest.champions).toMatchObject({ released: '2026-11-05' });
  expect(manifest.champions.note).toContain('live game');
  expect(() => buildSourceManifest({ '@pkmn/mods': '0.10.16' }, fetched)).toThrow('0.10.16');
});
