import type { TestCase } from "../utils";

export const pokedexesCases: TestCase[] = [
  // --- getPokedex ---
  {
    name: 'getPokedex - galar dex exists',
    method: 'getPokedex',
    args: ['galar'],
    expect: {
      notNull: true,
      matches: { id: 'galar', region: 'Galar', isDLC: false, isMainSeries: true },
    },
  },
  // --- getAllPokedexes ---
  {
    name: 'getAllPokedexes - includes blueberry dex',
    method: 'getAllPokedexes',
    args: [],
    expect: {
      includes: [{ id: 'blueberry', region: 'Paldea', isDLC: true, isMainSeries: true }],
    },
  },
  {
    name: 'getAllPokedexes - only dlc dexes',
    method: 'getAllPokedexes',
    args: [{isDLC: true}],
    expect: {
      includes: [
        { id: 'blueberry', region: 'Paldea', isDLC: true, isMainSeries: true },
        { id: 'crown-tundra', region: 'Galar', isDLC: true, isMainSeries: true }
      ],
      excludes: [{ id: 'galar', region: 'Galar', isDLC: false, isMainSeries: true }],
    }
  },
  {
    name: 'getAllPokedexes - only dexes that contain Pikachu',
    method: 'getAllPokedexes',
    args: [{ includes: ['pikachu'] }],
    expect: {
      includes: [
        { id: 'kanto', region: 'Kanto', isDLC: false, isMainSeries: true },
        { id: 'hoenn', region: 'Hoenn', isDLC: false, isMainSeries: true },
        { id: 'original-sinnoh', region: 'Sinnoh', isDLC: false, isMainSeries: true },
      ],
      excludes: [{ id: 'original-unova', region: 'Unova', isDLC: false, isMainSeries: true }],
    }
  }
]
