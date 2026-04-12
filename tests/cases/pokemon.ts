import type { TestCase } from '../utils.ts';

export const pokemonCases: TestCase[] = [
  // --- getPokemon ---
  {
    name: 'getPokemon - returns bulbasaur',
    method: 'getPokemon',
    args: ['bulbasaur'],
    expect: {
      notNull: true,
      matches: { id: 'bulbasaur', name: 'Bulbasaur', generation: 1 },
    },
  },
  {
    name: 'getPokemon - case insensitive',
    method: 'getPokemon',
    args: ['Charizard'],
    expect: { notNull: true, matches: { id: 'charizard' } },
  },
  {
    name: 'getPokemon - unknown returns undefined',
    method: 'getPokemon',
    args: ['fakemon'],
    expect: { isNull: true },
  },

  // --- getAllPokemon (no filter) ---
  {
    name: 'getAllPokemon - returns all',
    method: 'getAllPokemon',
    args: [],
    expect: { minCount: 1000 },
  },

  // --- type filter ---
  {
    name: 'getAllPokemon - fire types include charizard',
    method: 'getAllPokemon',
    args: [{ type: 'Fire' }],
    expect: {
      minCount: 60,
      includes: [{ id: 'charmander' }, { id: 'charizard' }, { id: 'moltres' }],
      excludes: [{ id: 'bulbasaur' }, { id: 'squirtle' }],
    },
  },
  {
    name: 'getAllPokemon - fire/flying dual type',
    method: 'getAllPokemon',
    args: [{ type: ['Fire', 'Flying'] }],
    expect: {
      includes: [{ id: 'charizard' }, { id: 'moltres' }],
      excludes: [{ id: 'charmander' }], // fire only, not flying
    },
  },
  {
    name: 'getAllPokemon - exclude fire type',
    method: 'getAllPokemon',
    args: [{ type: '!Fire' }],
    expect: {
      excludes: [{ id: 'charizard' }, { id: 'moltres' }],
      includes: [{ id: 'bulbasaur' }],
    },
  },

  // --- generation filter ---
  {
    name: 'getAllPokemon - gen 1 only',
    method: 'getAllPokemon',
    args: [{ generation: 1 }],
    expect: {
      minCount: 150,
      maxCount: 200,
      includes: [{ id: 'mewtwo', generation: 1 }],
      excludes: [{ id: 'chikorita' }],
    },
  },

  // --- tag filters ---
  {
    name: 'getAllPokemon - legendaries include mewtwo',
    method: 'getAllPokemon',
    args: [{ isLegendary: true }],
    expect: {
      minCount: 50,
      includes: [{ id: 'mewtwo' }, { id: 'articuno' }],
      excludes: [{ id: 'bulbasaur' }, { id: 'mew' }], // mew is mythical not legendary
    },
  },
  {
    name: 'getAllPokemon - mythicals include mew',
    method: 'getAllPokemon',
    args: [{ isMythical: true }],
    expect: {
      includes: [{ id: 'mew' }],
      excludes: [{ id: 'mewtwo' }],
    },
  },
  {
    name: 'getAllPokemon - baby pokemon',
    method: 'getAllPokemon',
    args: [{ isBaby: true }],
    expect: {
      includes: [{ id: 'pichu' }, { id: 'cleffa' }],
      excludes: [{ id: 'pikachu' }],
    },
  },
  {
    name: 'getAllPokemon - mega forms',
    method: 'getAllPokemon',
    args: [{ isMega: true }],
    expect: {
      includes: [{ id: 'charizard-mega-x' }],
      excludes: [{ id: 'charizard' }],
    },
  },
];
