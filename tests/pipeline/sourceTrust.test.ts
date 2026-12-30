import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSourceManifest, type SourceManifest } from '../../scripts/pipeline/manifest';
import { MAX_BASIS, SOURCE_TRUST, TIERS, trustFor, trustProblems, UPDATES } from '../../scripts/pipeline/sourceTrust';
import type { SourceTrust } from '../../src/records';

const root = join(import.meta.dirname, '../..');
const committed = JSON.parse(readFileSync(join(root, 'manifests/source-manifest.json'), 'utf-8')) as SourceManifest;
const sourceKeys = Object.keys(committed).filter(k => k !== 'trust');
const sound: SourceTrust = { tier: 'game-data', updates: 'frozen', basis: 'A table read from the game.' };

describe('source trust tiers', () => {
  test('every source in the committed manifest has an entry, and each entry is sound', () => {
    for (const key of sourceKeys) expect(committed.trust[key]).toBeDefined();
    for (const [key, trust] of Object.entries(committed.trust)) expect(trustProblems(key, trust)).toEqual([]);
  });

  test('the committed trust map is the one the build writes', () => {
    expect(committed.trust).toEqual(trustFor(sourceKeys));
    expect(Object.keys(committed.trust).sort()).toEqual([...sourceKeys, 'pkdex'].sort());
  });

  test('a build writes the trust of every source, whether or not it fetched it', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.3' }, { paged: {} } as never);
    expect(Object.keys(manifest.trust).sort()).toEqual([...sourceKeys, 'pkdex'].sort());
  });

  test('a source in the manifest with no tier fails the build', () => {
    expect(() => trustFor([...sourceKeys, 'newsource'])).toThrow('source "newsource" has no trust tier');
  });

  test('a trust entry for a source the manifest does not hold fails the build', () => {
    expect(() => trustFor(sourceKeys.filter(k => k !== 'pret'))).toThrow('names "pret"');
    expect(() => trustFor(sourceKeys, { ...SOURCE_TRUST, ghost: sound })).toThrow('names "ghost"');
  });

  test('an unknown tier or cadence, or a bad basis, fails the build', () => {
    const bad = (t: Partial<SourceTrust>) => trustFor(sourceKeys, { ...SOURCE_TRUST, pret: { ...sound, ...t } as SourceTrust });
    expect(() => bad({ tier: 'trusted' as never })).toThrow('unknown tier');
    expect(() => bad({ updates: 'daily' as never })).toThrow('unknown updates');
    expect(() => bad({ basis: '' })).toThrow('no basis');
    expect(() => bad({ basis: 'x'.repeat(MAX_BASIS) + '.' })).toThrow('over the limit');
    expect(() => bad({ basis: 'One sentence. And a second one.' })).toThrow('not one sentence');
    expect(() => bad({ basis: 'No full stop' })).toThrow('not one sentence');
  });

  test('the closed sets and their descriptions line up', () => {
    expect(Object.keys(TIERS).sort()).toEqual(['community-compiled', 'curated-database', 'derived', 'game-data']);
    expect(Object.keys(UPDATES).sort()).toEqual(['continuous', 'frozen', 'manual', 'per-game-update']);
  });

  test('raw game tables are game-data and the repository\'s own tables are derived', () => {
    for (const key of ['zaTextport', 'pkhex', 'pkhexWild', 'pkhexSpecial', 'pkhexRaids', 'pkhexEvent', 'xdCode', 'pret']) expect(SOURCE_TRUST[key as keyof typeof SOURCE_TRUST].tier).toBe('game-data');
    for (const key of ['pkmn', 'pokeapi', 'sprites', 'showdown', 'champions']) expect(SOURCE_TRUST[key as keyof typeof SOURCE_TRUST].tier).toBe('curated-database');
    expect(SOURCE_TRUST.pkdex.tier).toBe('derived');
  });
});
