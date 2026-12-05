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
