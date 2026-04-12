import type { TestCase } from '../utils.ts';

export const locationsCases: TestCase[] = [
  // --- getLocation ---
  {
    name: 'getLocation - pallet-town exists',
    method: 'getLocation',
    args: ['pallet-town'],
    expect: {
      notNull: true,
      matches: { id: 'pallet-town', region: 'Kanto' },
    },
  },
  {
    name: 'getLocation - unknown returns null',
    method: 'getLocation',
    args: ['fake-location'],
    expect: { isNull: true },
  },

  // --- getAllLocations ---
  {
    name: 'getAllLocations - returns locations',
    method: 'getAllLocations',
    args: [],
    expect: { minCount: 50 },
  },
  {
    name: 'getAllLocations - kanto locations',
    method: 'getAllLocations',
    args: [{ region: 'Kanto' }],
    expect: {
      minCount: 20,
      includes: [{ region: 'Kanto' }],
      excludes: [{ region: 'Johto' }],
    },
  },
  {
    name: 'getAllLocations - johto locations',
    method: 'getAllLocations',
    args: [{ region: 'Johto' }],
    expect: {
      minCount: 10,
      excludes: [{ region: 'Kanto' }],
    },
  },
  {
    name: 'getAllLocations - filter by species finds locations with pikachu',
    method: 'getAllLocations',
    args: [{ species: 'pikachu' }],
    expect: {
      minCount: 1,
    },
  },
  {
    name: 'getAllLocations - filter by game red',
    method: 'getAllLocations',
    args: [{ game: 'red' }],
    expect: {
      minCount: 10,
      includes: [{ games: ['red'] }],
    },
  },
];
