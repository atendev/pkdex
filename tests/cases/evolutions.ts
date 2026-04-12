import type { TestCase } from '../utils.ts';

export const evolutionsCases: TestCase[] = [
  // --- getEvolution ---
  {
    name: 'getEvolution - bulbasaur returns its chain',
    method: 'getEvolution',
    args: ['bulbasaur'],
    expect: {
      notNull: true,
      matches: { baseSpecies: 'bulbasaur' },
    },
  },
  {
    name: 'getEvolution - ivysaur returns same chain as bulbasaur',
    method: 'getEvolution',
    args: ['ivysaur'],
    expect: {
      notNull: true,
      matches: { baseSpecies: 'bulbasaur' },
    },
  },
  {
    name: 'getEvolution - venusaur returns same chain as bulbasaur',
    method: 'getEvolution',
    args: ['venusaur'],
    expect: {
      notNull: true,
      matches: { baseSpecies: 'bulbasaur' },
    },
  },
  {
    name: 'getEvolution - unknown species returns null',
    method: 'getEvolution',
    args: ['fakemon'],
    expect: { isNull: true },
  },

  // --- getAllEvolutions ---
  {
    name: 'getAllEvolutions - returns all chains',
    method: 'getAllEvolutions',
    args: [],
    expect: { minCount: 400 },
  },
  {
    name: 'getAllEvolutions - filter by species includes eevee chain',
    method: 'getAllEvolutions',
    args: [{ species: 'eevee' }],
    expect: {
      minCount: 1,
      includes: [{ baseSpecies: 'eevee' }],
    },
  },
];
