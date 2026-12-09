import { describe, expect, test } from 'bun:test';
import { checkPokedexEntries } from '../../scripts/checks/pokedex';
import { validate } from '../../scripts/checks/gate';

const group = (id: string, generation: number, pokedexes: string[]) => ({ id, generation, pokedexes });
const dex = (id: string, ...species: string[]) => ({ id, entries: species.map((s, i) => ({ species: s, number: i + 1 })) });
const species = {
  old: { id: 'old', introducedIn: 1, formes: ['old', 'old-mega'] },
  new: { id: 'new', introducedIn: 9, formes: ['new'] },
};

const input = (over: Partial<Parameters<typeof checkPokedexEntries>[0]> = {}) => ({
  versionGroups: { early: group('early', 1, ['regional']) },
  pokedexes: { regional: dex('regional', 'old') },
  species,
  ...over,
}) as Parameters<typeof checkPokedexEntries>[0];

describe('checkPokedexEntries', () => {
  test('a group dex listing a species from a later generation fails, one finding per group and dex', () => {
    const found = checkPokedexEntries(input({ pokedexes: { regional: dex('regional', 'old', 'new') } as never }));
    expect(found).toEqual([{ severity: 'error', check: 'pokedex:future-entry', message: 'early: the regional Pokédex lists species from a later generation: new' }]);
  });

  test('national is left out, even if a group lists it', () => {
    expect(checkPokedexEntries(input({
      versionGroups: { early: group('early', 1, ['national']) } as never,
      pokedexes: { national: dex('national', 'new') } as never,
    }))).toEqual([]);
  });

  test('a species whose every forme is absent is reported without failing', () => {
    const found = checkPokedexEntries(input({ presence: { early: { formes: { present: ['other'] } } } }));
    expect(found).toEqual([{ severity: 'report', check: 'pokedex:absent-entry', message: 'early: the regional Pokédex lists 1 species with no forme there: old' }]);
  });

  test('one present or unknown forme, or no roster, is not reported', () => {
    const quiet: Parameters<typeof checkPokedexEntries>[0]['presence'][] = [{ early: { formes: { present: ['old-mega'] } } }, { early: { formes: { present: [], unknown: ['old'] } } }, { early: {} }, {}];
    for (const presence of quiet) {
      expect(checkPokedexEntries(input({ presence }))).toEqual([]);
    }
  });

  test('a future species is an error only, not also an absent entry', () => {
    const found = checkPokedexEntries(input({
      pokedexes: { regional: dex('regional', 'new') } as never,
      presence: { early: { formes: { present: [] } } },
    }));
    expect(found.map(f => f.check)).toEqual(['pokedex:future-entry']);
  });

  test('the gate runs it', () => {
    const data = new Map<string, unknown>([
      ['versionGroups', input().versionGroups],
      ['pokedexes', { regional: dex('regional', 'new') }],
      ['species', species],
    ]);
    const { findings } = validate({ data, outputFiles: {}, fetched: { paged: {} } as never, exceptions: [] });
    expect(findings.map(f => f.check)).toContain('pokedex:future-entry');
  });
});
