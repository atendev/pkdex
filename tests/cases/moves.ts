import type { TestCase } from '../utils.ts';

export const movesCases: TestCase[] = [
  // --- getMove ---
  {
    name: 'getMove - returns flamethrower',
    method: 'getMove',
    args: ['flamethrower'],
    expect: {
      notNull: true,
      matches: { id: 'flamethrower', type: 'Fire', category: 'Special', power: 90 },
    },
  },
  {
    name: 'getMove - unknown returns null',
    method: 'getMove',
    args: ['fakemove'],
    expect: { isNull: true },
  },

  // --- getAllMoves (no filter) ---
  {
    name: 'getAllMoves - returns all',
    method: 'getAllMoves',
    args: [],
    expect: { minCount: 800 },
  },

  // --- type filter ---
  {
    name: 'getAllMoves - fire moves include flamethrower',
    method: 'getAllMoves',
    args: [{ type: 'Fire' }],
    expect: {
      minCount: 30,
      includes: [{ id: 'flamethrower' }, { id: 'fire-blast' }, { id: 'ember' }],
      excludes: [{ id: 'surf' }, { id: 'thunderbolt' }],
    },
  },

  // --- category filter ---
  {
    name: 'getAllMoves - physical fire moves with power > 80',
    method: 'getAllMoves',
    args: [{ type: 'Fire', category: 'Physical', minPower: 81 }],
    expect: {
      includes: [{ id: 'flare-blitz' }],
      excludes: [{ id: 'flamethrower' }], // special
    },
  },

  // --- priority filter ---
  {
    name: 'getAllMoves - negative priority moves',
    method: 'getAllMoves',
    args: [{ priorityMax: -1 }],
    expect: {
      includes: [{ id: 'trick-room' }],
      excludes: [{ id: 'quick-attack' }],
    },
  },
  {
    name: 'getAllMoves - priority +1 moves include quick-attack',
    method: 'getAllMoves',
    args: [{ priority: 1 }],
    expect: {
      includes: [{ id: 'quick-attack' }, { id: 'aqua-jet' }],
      excludes: [{ id: 'tackle' }],
    },
  },

  // --- generation filter ---
  {
    name: 'getAllMoves - gen 1 moves include tackle',
    method: 'getAllMoves',
    args: [{ generation: 1 }],
    expect: {
      includes: [{ id: 'tackle' }, { id: 'surf' }, { id: 'flamethrower' }],
      excludes: [{ id: 'scald' }], // gen 5
    },
  },
];
