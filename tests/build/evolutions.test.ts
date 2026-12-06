import { describe, expect, test } from 'bun:test';
import { toID } from '@pkmn/dex';
import { buildEvolutions, type EvolutionInputs } from '../../scripts/build/evolutions.ts';
import { loadModPruning } from '../../scripts/build/evolutionMods.ts';
import { parseConditionExpression } from '../../scripts/build/evolutionExpression.ts';
import { buildCrosswalk, loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { EVOLUTION_EVENTS, EvolutionMethodSchema } from '../../scripts/schema/index.ts';
import type { RawEvolutionChain, RawEvolutionRow } from '../../scripts/pipeline/rawTypes.ts';
import fixture from '../fixtures/sources/evolution-rows.json';
import golden from '../golden/evolutions.json';
import implied from '../../tables/evolution-implied-conditions.json';
import rocks from '../../tables/evolution-rocks.json';

const emptyCrosswalk = buildCrosswalk({ entries: [] });

const row = (over: Partial<RawEvolutionRow> & { to: string }): RawEvolutionRow => {
  const { to, ...rest } = over;
  return {
    id: 1, is_default: true, condition_expression: '', evolutiontrigger: { name: 'level-up' }, pokemonspecy: { name: to },
    required_pokemon_form: null, evolved_pokemon_form: null, versiongroup: { id: 1, name: 'red-blue' },
    min_level: null, min_happiness: null, min_affection: null, min_beauty: null, min_damage_taken: null, min_move_count: null, min_steps: null,
    nature_bitmask: null, near_special_rock: false, needs_multiplayer: false, needs_overworld_rain: false, turn_upside_down: false,
    percentage_chance: null, relative_physical_stats: null, time_of_day: '', gender_id: null,
    ItemByHeldItemId: null, item: null, move: null, usedmove: null, type: null, TypeByPartyTypeId: null, location: null, region: null,
    PokemonspecyByPartySpeciesId: null, PokemonspecyByTradeSpeciesId: null,
    ...rest,
  } as RawEvolutionRow;
};

const chain = (id: number, members: [string, string | null][]): RawEvolutionChain => ({
  id, item: null,
  pokemonspecies: members.map(([name, from], i) => ({ id: id * 10 + i, name, evolves_from_species_id: from === null ? null : id * 10 + members.findIndex(m => m[0] === from) })),
});

const toSpecies = (ids: string[]) => Object.fromEntries(ids.map(id => [id, { formes: [id] }]));

const base = (over: Partial<EvolutionInputs> = {}): EvolutionInputs => ({
  rows: [], chains: [chain(1, [['aaa', null], ['bbb', 'aaa']])], natures: [{ id: 1, name: 'hardy' }, { id: 2, name: 'bold' }],
  crosswalk: emptyCrosswalk, formResolutions: {}, species: toSpecies(['aaa', 'bbb']) as never, formes: {} as never,
  items: new Set(['moon-stone', 'strawberry-sweet', 'gimmighoul-coin']), moves: new Set(), types: new Set(['fairy']), natureIds: new Set(['hardy', 'bold']), abilities: new Set(['own-tempo']),
  locations: new Set(['eterna-forest']), regions: new Set(['alola']),
  implied: Object.fromEntries(EVOLUTION_EVENTS.map(e => [e, []])), rocks: {}, formConditions: {},
  ...over,
});

describe('buildEvolutions (synthetic rows)', () => {
  test('merges rows with equal conditions across version groups, and sets isDefault from is_default', () => {
    const rows = [
      row({ to: 'bbb', min_level: 16, versiongroup: { id: 2, name: 'gold-silver' }, is_default: false }),
      row({ id: 2, to: 'bbb', min_level: 16, versiongroup: { id: 1, name: 'red-blue' }, is_default: false }),
      row({ id: 3, to: 'bbb', min_level: 16, versiongroup: { id: 3, name: 'x-y' }, is_default: true }),
      row({ id: 4, to: 'bbb', min_level: 20, versiongroup: { id: 4, name: 'sword-shield' }, is_default: false }),
    ];
    const { chains } = buildEvolutions(base({ rows }));
    const methods = chains.aaa!.evolutions[0]!.methods;
    expect(methods).toHaveLength(2);
    expect(methods[0]).toEqual({ event: 'level-up', conditions: [{ kind: 'level', min: 16 }], recordedIn: ['red-blue', 'gold-silver', 'x-y'], isDefault: true });
    expect(methods[1]!.isDefault).toBe(false);
    for (const m of methods) EvolutionMethodSchema.parse(m);
  });

  test('orders conditions by the catalogue and adds the implied ones', () => {
    const rows = [row({ to: 'bbb', evolutiontrigger: { name: 'gimmighoul-coins' }, min_level: 5, gender_id: 1, time_of_day: 'night' })];
    const { chains } = buildEvolutions(base({ rows, implied: { ...base().implied, 'gimmighoul-coins': [{ condition: { kind: 'itemCount', item: 'gimmighoul-coin', count: 999 }, source: 'test' }] } }));
    expect(chains.aaa!.evolutions[0]!.methods[0]!.conditions.map(c => c.kind)).toEqual(['level', 'timeOfDay', 'gender', 'itemCount']);
  });

  test('turns a nature bitmask into nature ids', () => {
    const { chains } = buildEvolutions(base({ rows: [row({ to: 'bbb', nature_bitmask: 0b10 })] }));
    expect(chains.aaa!.evolutions[0]!.methods[0]!.conditions).toEqual([{ kind: 'nature', values: ['bold'] }]);
  });

  test('a drop resolution drops the row and notes it', () => {
    const cw = buildCrosswalk({ entries: [{ kind: 'drop', resource: 'pokemon-form', row: 'bbb-pattern', reason: 'pattern row' }] });
    const rows = [row({ to: 'bbb', evolved_pokemon_form: { id: 9, name: 'bbb-pattern' } }), row({ id: 2, to: 'bbb', min_level: 3 })];
    const { chains, notes } = buildEvolutions(base({ rows, crosswalk: cw, formResolutions: { 'bbb-pattern': { kind: 'drop', reason: 'pattern row' } } }));
    expect(chains.aaa!.evolutions).toHaveLength(1);
    expect(notes.some(n => n.includes('dropped'))).toBe(true);
  });

  test('keeps an appearance on the evolved end', () => {
    const rows = [row({ to: 'bbb', min_level: 3, evolved_pokemon_form: { id: 9, name: 'bbb-red' } })];
    const { chains } = buildEvolutions(base({ rows, formResolutions: { 'bbb-red': { kind: 'appearance', forme: 'bbb', appearance: 'red', via: 'exact', primary: true } } }));
    expect(chains.aaa!.evolutions[0]!.to).toEqual({ forme: 'bbb', appearance: 'red' });
  });

  describe('Milcery sweet check', () => {
    const spin = (form: string, held: string) => row({
      to: 'bbb', evolutiontrigger: { name: 'spin' }, condition_expression: 'SPIN_SEC 5 <', time_of_day: 'day',
      ItemByHeldItemId: { id: 1, name: held }, evolved_pokemon_form: { id: 9, name: form },
    });
    const form = { 'bbb-vanilla-cream-strawberry-sweet': { kind: 'appearance', forme: 'bbb', appearance: 'vanilla-cream', via: 'merge', primary: true } } as const;

    test('passes when the evolved form ends with the held sweet', () => {
      const { chains } = buildEvolutions(base({ rows: [spin('bbb-vanilla-cream-strawberry-sweet', 'strawberry-sweet')], formResolutions: form }));
      expect(chains.aaa!.evolutions[0]!.methods[0]!.conditions.map(c => c.kind)).toEqual(['timeOfDay', 'heldItem', 'spin']);
    });

    test('fails when the sweet does not match', () => {
      expect(() => buildEvolutions(base({ rows: [spin('bbb-vanilla-cream-strawberry-sweet', 'star-sweet')], formResolutions: form, items: new Set(['star-sweet']) }))).toThrow(/sweet check failed/);
    });
  });

  test('checks location, region and table references against the known sets', () => {
    expect(() => buildEvolutions(base({ rows: [row({ to: 'bbb', location: { name: 'nowhere' } })] }))).toThrow(/location nowhere is not a PokeAPI location/);
    expect(() => buildEvolutions(base({ rows: [row({ to: 'bbb', region: { name: 'nowhere' } })] }))).toThrow(/region nowhere is not a PokeAPI region/);
    const ok = buildEvolutions(base({ rows: [row({ to: 'bbb', location: { name: 'eterna-forest' }, region: { name: 'alola' } })] }));
    expect(ok.chains.aaa!.evolutions[0]!.methods[0]!.conditions).toEqual([{ kind: 'location', location: 'eterna-forest' }, { kind: 'region', region: 'alola' }]);
    expect(() => buildEvolutions(base({ implied: { ...base().implied, 'meltan-candies': [{ condition: { kind: 'candy', species: 'typo', count: 1 }, source: 'x' }] } }))).toThrow(/species typo does not exist/);
    expect(() => buildEvolutions(base({ formConditions: { f: { condition: { kind: 'ability', ability: 'typo' }, source: 'x' } } }))).toThrow(/ability typo does not exist/);
  });

  test('throws on an unknown trigger, an unknown expression and a stale table entry', () => {
    expect(() => buildEvolutions(base({ rows: [row({ to: 'bbb', evolutiontrigger: { name: 'mystery' } })] }))).toThrow(/unknown trigger mystery/);
    expect(() => buildEvolutions(base({ rows: [row({ to: 'bbb', condition_expression: 'NOPE' })] }))).toThrow(/unknown condition_expression/);
    expect(() => buildEvolutions(base({ rocks: { ccc: { rock: 'moss', source: 'x' } } }))).toThrow(/rocks table/);
    expect(() => buildEvolutions(base({ formConditions: { stale: { condition: { kind: 'ability', ability: 'own-tempo' }, source: 'x' } } }))).toThrow(/form-conditions table/);
    expect(() => buildEvolutions(base({ implied: { ...base().implied, bogus: [] } }))).toThrow(/not an evolution event/);
  });

  test('a form condition replaces the required form with the base forme and adds its condition', () => {
    const rows = [row({ to: 'bbb', min_level: 25, required_pokemon_form: { id: 8, name: 'aaa-tempo' }, evolved_pokemon_form: null })];
    const fc = { 'aaa-tempo': { condition: { kind: 'ability', ability: 'own-tempo' } as const, source: 'x' } };
    const { chains } = buildEvolutions(base({ rows, formConditions: fc, formResolutions: { 'aaa-tempo': { kind: 'id', id: 'aaa-dusk', via: 'map', primary: true } } }));
    const e = chains.aaa!.evolutions[0]!;
    expect(e.from).toEqual({ forme: 'aaa' });
    expect(e.methods[0]!.conditions).toEqual([{ kind: 'level', min: 25 }, { kind: 'ability', ability: 'own-tempo' }]);
  });

  test('a chain with two roots becomes one chain per root', () => {
    const chains2 = [chain(2, [['aaa', null], ['ddd', null]])];
    const { chains, notes } = buildEvolutions(base({ chains: chains2, species: toSpecies(['aaa', 'ddd']) as never }));
    expect(Object.keys(chains).sort()).toEqual(['aaa', 'ddd']);
    expect(notes.some(n => n.includes('2 roots'))).toBe(true);
  });
});

describe('parseConditionExpression', () => {
  test('reads the spin shapes', () => {
    expect(parseConditionExpression('SPIN_DIR 0 == SPIN_SEC 5 < &&', null)).toEqual([{ kind: 'spin', direction: 'clockwise', belowSeconds: 5 }]);
    expect(parseConditionExpression('SPIN_DIR 1 == SPIN_SEC 5 >= &&', null)).toEqual([{ kind: 'spin', direction: 'counterclockwise', minSeconds: 5 }]);
    expect(parseConditionExpression('SPIN_SEC 5 >=', null)).toEqual([{ kind: 'spin', minSeconds: 5 }]);
  });
  test('uses the row percentage for hidden-value splits', () => {
    expect(parseConditionExpression('EC 100 % 0 ==', 50)).toEqual([{ kind: 'individualChance', percent: 50 }]);
    expect(parseConditionExpression('PID 16 >> 10 % 2 <=', 1)).toEqual([{ kind: 'individualChance', percent: 1 }]);
    expect(parseConditionExpression('EC 100 % 0 ==', null)).toHaveProperty('error');
  });
  test('an empty expression has no conditions and an unknown one is an error', () => {
    expect(parseConditionExpression('  ', null)).toEqual([]);
    expect(parseConditionExpression('SOMETHING ELSE', null)).toHaveProperty('error');
  });
});

describe('golden records (Eevee, Wurmple, Milcery)', async () => {
  const cw = await loadCrosswalk('crosswalk/crosswalk.json');
  const species = Object.fromEntries(Object.entries({ ...fixture.defaultFormes, bisharp: 'bisharp', meltan: 'meltan' }).map(([id, forme]) => [id, { formes: [forme] }]));
  const { chains } = buildEvolutions({
    rows: fixture.rows as never, chains: fixture.chains as never, natures: fixture.natures, crosswalk: cw,
    formResolutions: fixture.formResolutions as never, species: species as never,
    formes: Object.fromEntries(Object.values({ ...fixture.defaultFormes, bisharp: 'bisharp', meltan: 'meltan' }).map(forme => [forme, { sourceIds: { showdown: toID(forme) } }])) as never,
    modPruning: loadModPruning(), groupOrder: { 'lets-go-pikachu-lets-go-eevee': 1, 'brilliant-diamond-shining-pearl': 2, 'legends-arceus': 3 },
    items: new Set([...fixture.items, 'gimmighoul-coin']), moves: new Set(), types: new Set(fixture.types), natureIds: new Set(fixture.natures.map(n => n.name)), abilities: new Set(), locations: new Set(fixture.locations), regions: new Set(),
    implied: implied as never, rocks: rocks as never, formConditions: {},
  });

  test('Eevee branches into eight evolutions, with the rock conditions on Leafeon and Glaceon', () => {
    expect(chains.eevee).toEqual(golden.eevee as never);
    expect(chains.eevee!.evolutions).toHaveLength(8);
  });
  test('Wurmple splits on a 50 percent chance', () => {
    expect(chains.wurmple).toEqual(golden.wurmple as never);
  });
  test('Milcery has nine Evolutions to Alcremie, seven sweets each', () => {
    expect(chains.milcery).toEqual(golden.milcery as never);
    expect(chains.milcery!.evolutions).toHaveLength(9);
    for (const e of chains.milcery!.evolutions) expect(e.methods).toHaveLength(7);
  });
});
