import type { TestCase } from '../utils.ts';

export const itemsCases: TestCase[] = [
  // --- getItem ---
  {
    name: 'getItem - returns leftovers',
    method: 'getItem',
    args: ['leftovers'],
    expect: {
      notNull: true,
      matches: { id: 'leftovers', name: 'Leftovers' },
    },
  },
  {
    name: 'getItem - unknown returns null',
    method: 'getItem',
    args: ['fakeitem'],
    expect: { isNull: true },
  },

  // --- getAllItems (no filter) ---
  {
    name: 'getAllItems - returns all',
    method: 'getAllItems',
    args: [],
    expect: { minCount: 500 },
  },

  // --- category filter ---
  {
    name: 'getAllItems - balls include master-ball',
    method: 'getAllItems',
    args: [{ category: 'ball' }],
    expect: {
      includes: [{ id: 'master-ball' }, { id: 'poke-ball' }, { id: 'great-ball' }],
      excludes: [{ id: 'potion' }, { id: 'leftovers' }],
    },
  },
  {
    name: 'getAllItems - hold items include leftovers',
    method: 'getAllItems',
    args: [{ category: 'hold' }],
    expect: {
      minCount: 50,
      includes: [{ id: 'leftovers' }, { id: 'life-orb' }, { id: 'choice-band' }],
      excludes: [{ id: 'master-ball' }, { id: 'poke-ball' }],
    },
  },

  // --- tag filter ---
  {
    name: 'getAllItems - mega stones',
    method: 'getAllItems',
    args: [{ tags: 'mega-stone' }],
    expect: {
      includes: [{ id: 'charizardite-x' }, { id: 'charizardite-y' }],
      excludes: [{ id: 'leftovers' }],
    },
  },
  {
    name: 'getAllItems - z-crystals',
    method: 'getAllItems',
    args: [{ tags: 'z-crystal' }],
    expect: {
      includes: [{ id: 'normalium-z' }, { id: 'firium-z' }],
      excludes: [{ id: 'leftovers' }, { id: 'charizardite-x' }],
    },
  },

  // --- generation filter ---
  {
    name: 'getAllItems - gen 2 items include leftovers',
    method: 'getAllItems',
    args: [{ generation: 2 }],
    expect: {
      includes: [{ id: 'leftovers' }, { id: 'kings-rock' }],
    },
  },
];
