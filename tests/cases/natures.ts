import type { TestCase } from '../utils.ts';

export const naturesCases: TestCase[] = [
  // --- getNature ---
  {
    name: 'getNature - returns adamant',
    method: 'getNature',
    args: ['adamant'],
    expect: {
      notNull: true,
      matches: { id: 'adamant', name: 'Adamant', increased: 'attack', decreased: 'specialAttack' },
    },
  },
  {
    name: 'getNature - unknown returns null',
    method: 'getNature',
    args: ['fakenature'],
    expect: { isNull: true },
  },

  // --- getAllNatures (no filter) ---
  {
    name: 'getAllNatures - returns all 25',
    method: 'getAllNatures',
    args: [],
    expect: { count: 25 },
  },

  // --- stat filters ---
  {
    name: 'getAllNatures - attack-boosting natures',
    method: 'getAllNatures',
    args: [{ increased: 'attack' }],
    expect: {
      count: 4,
      includes: [{ id: 'adamant' }, { id: 'brave' }, { id: 'lonely' }, { id: 'naughty' }],
      excludes: [{ id: 'jolly' }], // jolly boosts speed, not attack
    },
  },
  {
    name: 'getAllNatures - speed-boosting natures',
    method: 'getAllNatures',
    args: [{ increased: 'speed' }],
    expect: {
      count: 4,
      includes: [{ id: 'timid' }, { id: 'jolly' }, { id: 'hasty' }, { id: 'naive' }],
    },
  },
  {
    name: 'getAllNatures - neutral natures',
    method: 'getAllNatures',
    args: [{ neutral: true }],
    expect: {
      count: 5,
      includes: [{ id: 'hardy' }, { id: 'docile' }, { id: 'serious' }, { id: 'bashful' }, { id: 'quirky' }],
    },
  },
  {
    name: 'getAllNatures - non-neutral natures',
    method: 'getAllNatures',
    args: [{ neutral: false }],
    expect: {
      count: 20,
      excludes: [{ id: 'hardy' }],
    },
  },
];
