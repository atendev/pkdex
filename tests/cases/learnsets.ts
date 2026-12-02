import type { TestCase } from '../utils.ts';

export const learnsetsCases: TestCase[] = [
  // --- getLearnset ---
  {
    name: 'getLearnset - charizard has a learnset',
    method: 'getLearnset',
    args: ['charizard'],
    expect: {
      notNull: true,
      matches: { speciesId: 'charizard' },
    },
  },
  {
    name: 'getLearnset - unknown species returns null',
    method: 'getLearnset',
    args: ['fakemon'],
    expect: { isNull: true },
  },
  {
    name: 'getLearnset - charizard gen 1 learnset is not null',
    method: 'getLearnset',
    args: ['charizard', 1],
    expect: { notNull: true },
  },

  // --- getAllLearnsets ---
  {
    name: 'getAllLearnsets - returns all',
    method: 'getAllLearnsets',
    args: [],
    expect: { minCount: 800 },
  },
  {
    name: 'getAllLearnsets - filter by species',
    method: 'getAllLearnsets',
    args: [{ species: 'pikachu' }],
    expect: {
      count: 1,
      includes: [{ speciesId: 'pikachu' }],
    },
  },
  {
    name: 'getAllLearnsets - filter by move includes pokemon that learn surf',
    method: 'getAllLearnsets',
    args: [{ move: 'surf' }],
    expect: {
      minCount: 100,
      includes: [{ speciesId: 'squirtle' }, { speciesId: 'lapras' }],
      excludes: [{ speciesId: 'onix' }],
    },
  },
  {
    name: 'getAllLearnsets - filter by generation',
    method: 'getAllLearnsets',
    args: [{ generation: 1 }],
    expect: { minCount: 90, includes: [{ speciesId: 'bulbasaur' }, { speciesId: 'pikachu' }, { speciesId: 'charizard' }], excludes: [{ speciesId: 'chikorita' }] },
  },
];
