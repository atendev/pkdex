import type { TestCase } from '../utils.ts';

export const typesCases: TestCase[] = [
  // --- getType ---
  {
    name: 'getType - returns fire',
    method: 'getType',
    args: ['fire'],
    expect: {
      notNull: true,
      matches: { name: 'Fire' },
    },
  },
  {
    name: 'getType - unknown returns null',
    method: 'getType',
    args: ['faketype'],
    expect: { isNull: true },
  },

  // --- getAllTypes (no filter) ---
  {
    name: 'getAllTypes - returns all 18',
    method: 'getAllTypes',
    args: [],
    expect: { count: 18 },
  },

  // --- immunity filter ---
  {
    name: 'getAllTypes - immune to electric (ground)',
    method: 'getAllTypes',
    args: [{ immunities: 'Electric' }],
    expect: {
      includes: [{ name: 'Ground' }],
      excludes: [{ name: 'Water' }, { name: 'Fire' }],
    },
  },
  {
    name: 'getAllTypes - immune to ground (flying and others)',
    method: 'getAllTypes',
    args: [{ immunities: 'Ground' }],
    expect: {
      includes: [{ name: 'Flying' }],
    },
  },
  {
    name: 'getAllTypes - immune to normal (ghost)',
    method: 'getAllTypes',
    args: [{ immunities: 'Normal' }],
    expect: {
      includes: [{ name: 'Ghost' }],
    },
  },

  // --- weakness filter ---
  {
    name: 'getAllTypes - weak to fire',
    method: 'getAllTypes',
    args: [{ weaknesses: 'Fire' }],
    expect: {
      includes: [{ name: 'Grass' }, { name: 'Bug' }, { name: 'Ice' }, { name: 'Steel' }],
      excludes: [{ name: 'Water' }, { name: 'Fire' }],
    },
  },

  // --- resistance filter ---
  {
    name: 'getAllTypes - resist fire',
    method: 'getAllTypes',
    args: [{ resistances: 'Fire' }],
    expect: {
      includes: [{ name: 'Water' }, { name: 'Rock' }, { name: 'Fire' }],
      excludes: [{ name: 'Grass' }],
    },
  },

];
