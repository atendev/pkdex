import { describe, test } from 'bun:test';
import { Dex } from '@pkdex';
import { assertCase, type TestCase } from './utils.ts';

import { pokemonCases } from './cases/pokemon.ts';
import { movesCases } from './cases/moves.ts';
import { itemsCases } from './cases/items.ts';
import { abilitiesCases } from './cases/abilities.ts';
import { naturesCases } from './cases/natures.ts';
import { typesCases } from './cases/types.ts';
import { evolutionsCases } from './cases/evolutions.ts';
import { learnsetsCases } from './cases/learnsets.ts';
import { locationsCases } from './cases/locations.ts';
import { pokedexesCases } from './cases/pokedexes.ts';

const suites: { name: string; cases: TestCase[] }[] = [
  { name: 'pokemon',    cases: pokemonCases },
  { name: 'moves',      cases: movesCases },
  { name: 'items',      cases: itemsCases },
  { name: 'abilities',  cases: abilitiesCases },
  { name: 'natures',    cases: naturesCases },
  { name: 'types',      cases: typesCases },
  { name: 'evolutions', cases: evolutionsCases },
  { name: 'learnsets',  cases: learnsetsCases },
  { name: 'locations',  cases: locationsCases },
  { name: 'pokedexes',  cases: pokedexesCases }
];

for (const suite of suites) {
  describe(suite.name, () => {
    for (const testCase of suite.cases) {
      test(testCase.name, () => {
        const result = (Dex as unknown as Record<string, (...args: unknown[]) => unknown>)[testCase.method]!(...testCase.args);
        assertCase(result, testCase.expect);
      });
    }
  });
}
