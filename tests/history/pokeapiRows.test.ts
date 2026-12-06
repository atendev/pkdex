import { describe, expect, test } from 'bun:test';
import { differenceFromReference } from '../../scripts/history/pokeapiDifference';
import { efficacyAt, historyGroups, moveHistories, pastStats, pokemonValues } from '../../scripts/history/pokeapiRows';
import { fetchPagedSource } from '../../scripts/pipeline/sources';
import { SourceCache } from '../../scripts/pipeline/cache';
import { fixtureSources } from '../../scripts/pipeline/fixtureSources';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const deps = { ...fixtureSources(), cache: new SourceCache({ dir: mkdtempSync(join(tmpdir(), 'pkdex-history-')) }) };
const rows = async <K extends Parameters<typeof fetchPagedSource>[1]>(id: K) => (await fetchPagedSource(deps, id)).rows;

describe('PokeAPI history rows', () => {
  test("a move's change rows give its difference from the reference group", async () => {
    const groups = historyGroups(await rows('games'));
    const hypnosis = moveHistories(await rows('moveValues'), await rows('moveChanges')).get('hypnosis')!;
    expect(differenceFromReference(hypnosis.current, hypnosis.rows, 'diamond-pearl', groups)).toEqual({ accuracy: 70 });
    expect(differenceFromReference(hypnosis.current, hypnosis.rows, 'platinum', groups)).toEqual({});
  });

  test('types, abilities and stats are read as of a generation', async () => {
    const values = pokemonValues(await rows('pokemonTraits'), await rows('typePast'), await rows('abilityPast'));
    expect(values('clefairy', 5)?.types).toEqual(['normal']);
    expect(values('clefairy', 6)?.types).toEqual(['fairy']);
    expect(values('bulbasaur', 4)?.abilities[3]).toBeUndefined();
    expect(values('bulbasaur', 5)?.abilities[3]).toBe('chlorophyll');
    const stats = pastStats(await rows('statPast'));
    expect(stats('bulbasaur', { 'special-attack': 65, 'special-defense': 60 }, 1)).toMatchObject({ 'special-defense': 65 });
    expect(stats('bulbasaur', { 'special-defense': 60 }, 2)).toEqual({ 'special-defense': 60 });
  });

  test('the type chart is read as of a generation', async () => {
    const [current, past] = [await rows('efficacy'), await rows('efficacyPast')];
    expect(efficacyAt(current, past, 5).get('ghost:steel')).toBe(50);
    expect(efficacyAt(current, past, 6).get('ghost:steel')).toBe(100);
  });
});
