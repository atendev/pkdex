import { describe, expect, it } from 'bun:test';
import { buildSpecialEncounters, type SpecialInput } from '../../scripts/build/specialEncounters';
import type { PkhexSpecialRow } from '../../scripts/history/pkhexSpecial';

const row = (extra: Partial<PkhexSpecialRow> = {}): PkhexSpecialRow => ({ array: 'Test.List', games: ['red'], species: 1, form: 0, level: 5, ...extra });
const input = (extra: Partial<SpecialInput> = {}): SpecialInput => ({
  rows: [row()],
  formeOf: species => (species === 1 ? 'bulbasaur' : 'ivysaur'),
  formes: { bulbasaur: { species: 'bulbasaur', abilities: { '0': 'overgrow' } }, ivysaur: { species: 'ivysaur', abilities: { '0': 'overgrow' } } },
  species: { bulbasaur: { num: 1, formes: ['bulbasaur'] }, ivysaur: { num: 2, formes: ['ivysaur'] } },
  moves: { tackle: { num: 33, type: 'normal' }, payback: { num: 371, type: 'dark' }, 'shadow-down': { num: 371, type: 'shadow' } },
  items: new Set(),
  itemName: () => undefined,
  places: { red: { 16: 'pallet-town' } },
  locations: new Set(['pallet-town', 'cerulean-city']),
  pokeapi: {},
  ranch: { lineup: [], teams: [] },
  trades: [],
  games: ['red'],
  ...extra,
});
const rowsOf = (extra: Partial<SpecialInput>) => buildSpecialEncounters(input(extra)).rows.bulbasaur;
const gift = (method: string, location = 'pallet-town') => ({ area: `${location}-area`, location, version: 'red', forme: 'bulbasaur', method, conditions: [], minLevel: 5, maxLevel: 5, rate: 100 });

describe('special encounters', () => {
  it('ships a row whose location number joins to nothing without a location', () => {
    const built = buildSpecialEncounters(input({ rows: [row({ location: 99 })], pokeapi: { bulbasaur: [gift('gift')] } }));
    expect(built.rows.bulbasaur).toEqual([{ game: 'red', forme: 'bulbasaur', kind: 'gift', level: 5 }]);
    expect(built.counts.joined.red).toEqual({ joined: 0, numbered: 1 });
  });

  it('gives a roaming Pokemon no location, and its kind from PokeAPI anywhere', () => {
    expect(rowsOf({ rows: [row({ location: 16, roaming: true })], pokeapi: { bulbasaur: [gift('static', 'cerulean-city')] } })).toEqual([{ game: 'red', forme: 'bulbasaur', kind: 'static', level: 5 }]);
  });

  it('reads a move number as the main series move where a Shadow move shares it', () => {
    expect(rowsOf({ rows: [row({ moves: [371] })] })![0]!.moves).toEqual(['payback']);
  });

  it('keeps a weather spawn with fixed moves, and gives a wandering one no location', () => {
    expect(rowsOf({ rows: [row({ location: 16, weather: true, moves: [33] })] })![0]!.location).toBe('pallet-town');
    expect(rowsOf({ rows: [row({ location: 16, weather: true, crossover: true, ivs: { perfect: 3 } })] })![0]!.location).toBeUndefined();
  });

  it('takes a kind only from PokeAPI for the forme and game', () => {
    expect(rowsOf({ rows: [row({ location: 16 })] })).toEqual([{ game: 'red', forme: 'bulbasaur', level: 5, location: 'pallet-town' }]);
    expect(rowsOf({ rows: [row({ location: 16 })], pokeapi: { bulbasaur: [gift('static')] } })![0]!.kind).toBe('static');
    expect(rowsOf({ rows: [row({ location: 16 })], pokeapi: { bulbasaur: [gift('static', 'cerulean-city')] } })![0]!.kind).toBeUndefined();
  });

  it('takes the place from PokeAPI where the game numbers none', () => {
    expect(rowsOf({ pokeapi: { bulbasaur: [gift('gift', 'cerulean-city')] } })![0]!.location).toBe('cerulean-city');
  });

  it('ships a trade once, with what it asks and its place from Bulbapedia', () => {
    const trades = [{ game: 'red', gives: { dex: 1, species: 'bulbasaur' }, asks: { dex: 2, species: 'ivysaur' }, location: 'Cerulean City' }];
    expect(rowsOf({ rows: [row({ trade: true })], trades })).toEqual([{ game: 'red', forme: 'bulbasaur', kind: 'trade', level: 5, location: 'cerulean-city', asksFor: 'ivysaur' }]);
  });

  it('leaves out promotions and weather spawns, and omits the level of a range', () => {
    const built = buildSpecialEncounters(input({ rows: [row({ promotion: true }), row({ weather: true }), row({ levelMax: 9 }), row({ level: 70, weather: true, ivs: { perfect: 3 } })] }));
    expect(built.rows.bulbasaur).toEqual([{ game: 'red', forme: 'bulbasaur' }, { game: 'red', forme: 'bulbasaur', level: 70, ivs: { perfect: 3 } }]);
    expect(built.findings.map(f => f.check)).toEqual(['special-weather']);
  });
});
