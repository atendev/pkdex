import type { TestCase } from '../utils.ts';

export const abilitiesCases: TestCase[] = [
  // --- getAbility ---
  {
    name: 'getAbility - returns levitate',
    method: 'getAbility',
    args: ['levitate'],
    expect: {
      notNull: true,
      matches: { id: 'levitate', name: 'Levitate' },
    },
  },
  {
    name: 'getAbility - unknown returns null',
    method: 'getAbility',
    args: ['fakeability'],
    expect: { isNull: true },
  },

  // --- getAllAbilities (no filter) ---
  {
    name: 'getAllAbilities - returns all',
    method: 'getAllAbilities',
    args: [],
    expect: { minCount: 200 },
  },

  // --- tag filter ---
  {
    name: 'getAllAbilities - weather setters include drizzle',
    method: 'getAllAbilities',
    args: [{ tags: 'set-weather' }],
    expect: {
      includes: [{ id: 'drizzle' }, { id: 'drought' }, { id: 'snow-warning' }],
      excludes: [{ id: 'levitate' }],
    },
  },
  {
    name: 'getAllAbilities - type immunities include flash-fire and volt-absorb',
    method: 'getAllAbilities',
    args: [{ tags: 'type-immunity' }],
    expect: {
      includes: [{ id: 'flash-fire' }, { id: 'volt-absorb' }, { id: 'water-absorb' }, { id: 'lightning-rod' }],
      excludes: [{ id: 'drizzle' }, { id: 'levitate' }], // levitate is hazard-immunity, not type-immunity
    },
  },
  {
    name: 'getAllAbilities - breakable abilities include levitate',
    method: 'getAllAbilities',
    args: [{ tags: 'breakable' }],
    expect: {
      includes: [{ id: 'levitate' }, { id: 'wonder-guard' }],
    },
  },

  // --- generation filter ---
  {
    name: 'getAllAbilities - gen 3 abilities include intimidate',
    method: 'getAllAbilities',
    args: [{ generation: 3 }],
    expect: {
      includes: [{ id: 'intimidate' }, { id: 'levitate' }, { id: 'drizzle' }],
    },
  },
];
