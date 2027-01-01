import { describe, expect, test } from 'bun:test';
import { Dex } from '@pkmn/dex';
import { buildSpecies, type KindTable, type SpeciesBuildInput, type TriggerTable } from '../../scripts/build/species.ts';
import { loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { marker } from '../../scripts/history/markers.ts';
import type { RawPokemonSupplement } from '../../scripts/pipeline/rawTypes.ts';
import allKinds from '../../tables/forme-kinds.json';
import allTriggers from '../../tables/forme-triggers.json';

const cw = await loadCrosswalk('crosswalk/crosswalk.json');

const NAMES = ['Pikachu', 'Pikachu-Gmax', 'Pikachu-Original', 'Pikachu-Alola', 'Charizard', 'Charizard-Mega-X', 'Charizard-Mega-Y', 'Charizard-Gmax', 'Vivillon', 'Vivillon-Fancy', 'Vivillon-Pokeball', 'Alcremie', 'Alcremie-Gmax', 'Giratina', 'Giratina-Origin', 'Oinkologne', 'Oinkologne-F'];
const subset = Dex.species.all().filter(s => NAMES.includes(s.name));
const dex = { species: { all: () => subset, get: (n: string) => Dex.species.get(n) }, moves: Dex.moves, items: Dex.items, abilities: Dex.abilities, learnsets: Dex.learnsets } as unknown as typeof Dex;
const idsOf = (names: string[]) => names.map(n => n.toLowerCase().replace(/[^a-z0-9]/g, ''));

const kinds: KindTable = Object.fromEntries(Object.entries(allKinds).filter(([n]) => NAMES.includes(n))) as KindTable;
const triggers: TriggerTable = Object.fromEntries(Object.entries(allTriggers).filter(([id]) => idsOf(NAMES).includes(id) || NAMES.some(n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-') === id))) as TriggerTable;

const stat = (name: string, effort = 0) => ({ base_stat: 50, effort, stat: { name } });
const row = (name: string, over: Partial<RawPokemonSupplement> & { species?: string; rate?: number } = {}): RawPokemonSupplement => ({
  id: 1,
  name,
  is_default: true,
  base_experience: 100,
  height: 10,
  pokemonstats: [stat('hp', 1), stat('attack'), stat('defense'), stat('special-attack'), stat('special-defense'), stat('speed')],
  pokemonspecy: over.species === undefined ? null : {
    name: over.species, base_happiness: 50, capture_rate: 45, hatch_counter: 10, evolution_chain_id: 1, is_legendary: false, is_mythical: false, is_baby: false, growthrate: { name: 'medium' },
    pokemonegggroups: [{ egggroup: { name: 'ground' } }], gender_rate: over.rate ?? 4, pokemoncolor: { name: 'red' }, pokemonshape: { name: 'quadruped' },
    pokemonspeciesnames: [{ genus: 'Test Pokémon' }],
  },
  pokemonitems: [],
  ...over,
});

const pokemonRows = [
  row('pikachu', { species: 'pikachu' }),
  row('pikachu-gmax', { is_default: false }),
  row('pikachu-original-cap', { is_default: false }),
  row('pikachu-alola-cap', { is_default: false }),
  row('charizard', { species: 'charizard' }),
  row('charizard-mega-x', { is_default: false }),
  row('charizard-mega-y', { is_default: false }),
  row('charizard-gmax', { is_default: false }),
  row('vivillon', { species: 'vivillon' }),
  row('vivillon-fancy', { is_default: false }),
  row('alcremie', { species: 'alcremie' }),
  row('alcremie-gmax', { is_default: false }),
  row('giratina-altered', { species: 'giratina' }),
  row('giratina-origin', { is_default: false }),
  row('oinkologne-male', { species: 'oinkologne', rate: 4 }),
  row('oinkologne-female', { is_default: false }),
];

const input = (over: Partial<SpeciesBuildInput> = {}): SpeciesBuildInput => ({
  pokemonRows,
  formRows: [{ id: 1, versiongroup: null, name: 'vivillon-poke-ball', form_name: 'poke-ball', is_default: false, pokemon_id: 1, pokemon: { name: 'vivillon' }, pokemonformnames: [] }],
  traitRows: (over.pokemonRows ?? pokemonRows).flatMap(r => (r.pokemonspecy ? [{ name: r.pokemonspecy.name, has_gender_differences: false, pokemonhabitat: null }] : [])),
  itemNames: [],
  rawGames: [],
  crosswalk: cw,
  kinds,
  triggers,
  dex,
  ...over,
});

const built = await buildSpecies(input());

describe('species', () => {
  test('one species per default forme with formes in formeOrder', () => {
    expect(Object.keys(built.species).sort()).toEqual(['alcremie', 'charizard', 'giratina', 'oinkologne', 'pikachu', 'vivillon']);
    expect(built.species.charizard!.formes).toEqual(['charizard', 'charizard-mega-x', 'charizard-mega-y', 'charizard-gmax']);
    expect(built.species.pikachu!.genderRatio).toEqual({ female: 4 });
  });
});

describe('forme kinds and battle-only links', () => {
  test('kind comes from the table and defaults are default', () => {
    expect(built.formes['charizard']!.kind).toBe('default');
    expect(built.formes['charizard-mega-x']!.kind).toBe('mega');
    expect(built.formes['charizard-gmax']!.kind).toBe('gmax');
  });

  test('battle-only formes revert to the form they come from and carry the trigger', () => {
    expect(built.formes['charizard-mega-x']!.revertsTo).toEqual(['charizard']);
    expect(built.formes['charizard-mega-x']!.trigger).toEqual({ items: ['charizardite-x'] });
    expect(built.formes['charizard-gmax']!.revertsTo).toEqual(['charizard']);
    expect(built.formes['charizard-gmax']!.trigger).toEqual({ condition: 'gigantamax' });
  });

  test('a permanent change links changesFrom with its trigger', () => {
    expect(built.formes['giratina-origin']!.changesFrom).toBe('giratina');
    expect(built.formes['giratina-origin']!.trigger).toEqual({ items: ['griseous-core'] });
  });

  test('a forme missing from the kind table fails the build, and a stale table entry too', async () => {
    const { 'Charizard-Mega-Y': _dropped, ...rest } = kinds;
    await expect(buildSpecies(input({ kinds: rest as KindTable }))).rejects.toThrow(/Charizard-Mega-Y.*kind table/);
    await expect(buildSpecies(input({ kinds: { ...kinds, 'Missingno-Mega': { kind: 'mega' } } as KindTable }))).rejects.toThrow(/matches no forme/);
  });
});

describe('appearances', () => {
  test('an empty appearance baseForme still fails the build', async () => {
    const vivillon = { ...Dex.species.get('Vivillon'), baseForme: '' };
    const broken = { ...dex, species: { all: () => subset.map(s => (s.name === 'Vivillon' ? vivillon : s)), get: (n: string) => Dex.species.get(n) } } as unknown as typeof Dex;
    await expect(buildSpecies(input({ dex: broken }))).rejects.toThrow(/vivillon has appearances and an empty baseForme/);
  });

  test('Pok\u00e9athlon stats come from the forme\u2019s form row, and an appearance holds only a differing set', async () => {
    const stats = (base: number) => {
      const range = { min: 1, base, max: 5 };
      return { speed: range, power: range, skill: range, stamina: range, jump: range };
    };
    const formRow = (id: number, name: string, is_default: boolean) => ({ id, versiongroup: null, name, form_name: name, is_default, pokemon_id: 1, pokemon: { name: 'vivillon' }, pokemonformnames: [] });
    const result = await buildSpecies(input({
      formRows: [formRow(1, 'vivillon-meadow', true), formRow(2, 'vivillon-fancy', false), formRow(3, 'vivillon-poke-ball', false)],
      pokeathlon: new Map([[1, stats(2)], [2, stats(2)], [3, stats(3)]]),
      switchable: { vivillon: 'test' },
    }));
    const vivillon = result.formes['vivillon']!;
    expect(vivillon.pokeathlon).toEqual(stats(2));
    expect(vivillon.switchableAppearances).toBe(true);
    expect(vivillon.appearances!.filter(a => a.pokeathlon).map(a => a.id)).toEqual(['pokeball']);
  });

  test('a switchable entry that names no forme fails the build', async () => {
    await expect(buildSpecies(input({ switchable: { missingno: 'test' } }))).rejects.toThrow(/"missingno" matches no forme/);
  });

  test('Pikachu caps are formes of kind alternate that take their PokeAPI cap rows, not appearances', () => {
    expect(built.formes['pikachu']!.appearances).toBeUndefined();
    for (const id of ['pikachu-original', 'pikachu-alola']) {
      expect(built.formes[id]!.kind).toBe('alternate');
      expect(built.formes[id]!.sourceIds.pokeapi).toBe(`${id}-cap`);
    }
  });

  test('Vivillon patterns are appearances and the Poke Ball pattern joins them through the crosswalk', () => {
    const vivillon = built.formes['vivillon']!;
    const ids = vivillon.appearances!.map(a => a.id);
    expect(ids).toContain('pokeball');
    expect(ids).toContain('icy-snow');
    const pokeball = vivillon.appearances!.find(a => a.id === 'pokeball')!;
    expect(pokeball.sourceIds.pokeapi).toBe('vivillon-poke-ball');
    expect(built.formes['vivillon-pokeball']).toBeUndefined();
    expect(built.formes['vivillon-fancy']).toBeDefined();
    expect(vivillon.defaultAppearance).toBe('meadow');
  });

  test('Alcremie creams are appearances of one forme and Gmax is its own forme', () => {
    expect(built.formes['alcremie']!.appearances!.length).toBe(Dex.species.get('Alcremie').cosmeticFormes!.length + 1);
    expect(built.formes['alcremie-gmax']!.kind).toBe('gmax');
  });
});

describe('absences and exceptions', () => {
  test('a forme with no PokeAPI row records the missing fields instead of a placeholder', () => {
    const gmax = built.formes['pikachu-gmax']!;
    expect(built.absences).toContainEqual({ entity: 'forme', id: 'pikachu-gmax', field: 'weight' });
    expect('weight' in gmax).toBe(false);
  });

  test('a missing height is an absence and the record holds a no-source marker', async () => {
    const result = await buildSpecies(input({ pokemonRows: pokemonRows.map(r => (r.name === 'pikachu-gmax' ? { ...r, height: null } : r)) }));
    expect(result.absences).toContainEqual({ entity: 'forme', id: 'pikachu-gmax', field: 'height' });
    expect(result.formes['pikachu-gmax']!.height).toEqual(marker('no-source'));
  });

  test('a forme whose PokeAPI row has no experience or EV yield holds a marker in both fields, and a Gigantamax weight stays left out', async () => {
    const result = await buildSpecies(input({ pokemonRows: pokemonRows.map(r => (r.name === 'pikachu-gmax' ? { ...r, height: null, base_experience: null, pokemonstats: [] } : r)) }));
    const gmax = result.formes['pikachu-gmax']!;
    expect(gmax.baseExperience).toEqual(marker('no-source'));
    expect(gmax.evYield).toEqual(marker('no-source'));
    expect('weight' in gmax).toBe(false);
  });

  test('a species with a male and a female forme takes its pre-evolution\'s ratio when PokeAPI gives one forme\'s share', async () => {
    const withPrevo = (rate: number) => {
      const sub = Dex.species.all().filter(s => [...NAMES, 'Lechonk'].includes(s.name));
      const rows = [...pokemonRows.map(r => (r.name === 'oinkologne-male' && r.pokemonspecy ? { ...r, pokemonspecy: { ...r.pokemonspecy, gender_rate: rate } } : r)), row('lechonk', { species: 'lechonk', rate: 6 })];
      return buildSpecies(input({ dex: { ...dex, species: { all: () => sub, get: (n: string) => Dex.species.get(n) } } as unknown as typeof Dex, pokemonRows: rows }));
    };
    for (const share of [0, 8]) {
      const built = await withPrevo(share);
      expect(built.species.oinkologne!.genderRatio).toEqual({ female: 6 });
      expect(built.formes['oinkologne']!.fixedGender).toBe('M');
      expect(built.formes['oinkologne-f']!.fixedGender).toBe('F');
      expect(built.notes.filter(n => n.includes('genderRatio'))).toEqual([`species oinkologne: genderRatio 6 is Lechonk's, PokeAPI's ${share} is one gender forme's share`]);
    }
    const stands = await withPrevo(4);
    expect(stands.species.oinkologne!.genderRatio).toEqual({ female: 4 });
    expect(stands.notes.filter(n => n.includes('genderRatio'))).toEqual([]);
  });

  test('a ratio that forbids a forme and has no pre-evolution to correct it needs an exception', async () => {
    const zero = pokemonRows.map(r => (r.name === 'oinkologne-male' && r.pokemonspecy ? { ...r, pokemonspecy: { ...r.pokemonspecy, gender_rate: 0 } } : r));
    await expect(buildSpecies(input({ pokemonRows: zero }))).rejects.toThrow(/oinkologne-f: fixedGender F is not allowed/);
    const result = await buildSpecies(input({ pokemonRows: zero, fixedGenderExceptions: { allows: key => key === 'oinkologne-f' } }));
    expect(result.formes['oinkologne-f']!.fixedGender).toBe('F');
  });

  test('a default forme ignores @pkmn trigger fields, an unlinked non-default forme does not', async () => {
    const names = [...NAMES, 'Ogerpon', 'Ogerpon-Teal-Tera'];
    const sub = Dex.species.all().filter(s => names.includes(s.name));
    const odex = { ...dex, species: { all: () => sub, get: (n: string) => Dex.species.get(n) } } as unknown as typeof Dex;
    const rows = [...pokemonRows, row('ogerpon', { species: 'ogerpon' }), row('ogerpon-teal-tera', { is_default: false, height: null })];
    const result = await buildSpecies(input({ dex: odex, pokemonRows: rows, kinds: { ...kinds, 'Ogerpon-Teal-Tera': { kind: 'alternate' } } as KindTable }));
    expect(result.formes['ogerpon']!.trigger).toBeUndefined();
    expect(result.absences).toContainEqual({ entity: 'forme', id: 'ogerpon-teal-tera', field: 'height' });
  });
});

describe('Pokédex entries', () => {
  const rawGames: SpeciesBuildInput['rawGames'] = ['red', 'sword'].map((name, i) => ({ id: i + 1, name, versionnames: [], versiongroup: { name, order: i + 1, generation: { id: 1 }, versiongroupregions: [] } }));
  const entry = (version: string, flavor_text: string) => ({ flavor_text, pokemonspecy: { name: 'pikachu' }, version: { name: version } });

  test('one entry per game in game order, with the line breaks removed', async () => {
    const result = await buildSpecies(input({ rawGames, flavorTextRows: [entry('sword', 'Two\nlines.'), entry('red', 'Elec­\ntric, fire-\nproof\fPOKéMON.')] }));
    expect(result.species.pikachu!.flavorText).toEqual([{ game: 'red', text: 'Electric, fire-proof POKéMON.' }, { game: 'sword', text: 'Two lines.' }]);
    expect(result.species.charizard!.flavorText).toBeUndefined();
  });

  test('an entry of an unknown game fails the build', async () => {
    await expect(buildSpecies(input({ rawGames, flavorTextRows: [entry('gold', 'Text.')] }))).rejects.toThrow(/gold is not a game/);
  });
});
