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
];
