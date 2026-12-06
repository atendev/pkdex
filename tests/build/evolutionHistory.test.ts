import { describe, expect, test } from 'bun:test';
import { buildEvolutions, sourceErrorKey, type EvolutionInputs } from '../../scripts/build/evolutions.ts';
import { loadModPruning, modDropsEdge, PRUNING_GROUPS, type ModEdges } from '../../scripts/build/evolutionMods.ts';
import { checkEvolutionAbsence } from '../../scripts/checks/evolutions.ts';
import { checkStaleExceptions } from '../../scripts/checks/stale.ts';
import { buildCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { ExceptionSet } from '../../scripts/pipeline/exceptions.ts';
import { EVOLUTION_EVENTS, type EvolutionChain } from '../../scripts/schema/index.ts';
import type { RawEvolutionRow } from '../../scripts/pipeline/rawTypes.ts';
import { evolutionAt, evolutionStatus, presenceIn } from '../../src/evolutionStatus.ts';
import type { Evolution } from '../../src/records.ts';

const allowing = (keys: string[]) => ({ allows: (k: string) => keys.includes(k) });
const method = (recordedIn: string[], isDefault = true, conditions: EvolutionChain['evolutions'][number]['methods'][number]['conditions'] = []) => ({ event: 'level-up' as const, conditions, recordedIn, isDefault });
const edge = (over: Partial<Evolution> = {}): Evolution => ({ from: { forme: 'aaa' }, to: { forme: 'bbb' }, absentIn: [], methods: [method(['red-blue'])], ...over }) as Evolution;

describe('evolutionStatus', () => {
  const input = { mechanic: 'present' as const, from: 'present' as const, to: 'present' as const, absentIn: [], group: 'red-blue' };
  test('the mechanic decides first', () => {
    expect(evolutionStatus({ ...input, mechanic: 'not-in-sources' })).toBe('unknown');
    expect(evolutionStatus({ ...input, mechanic: 'absent', from: 'unknown' })).toBe('absent');
    expect(evolutionStatus({ ...input, mechanic: 'not-in-sources', from: 'absent' })).toBe('unknown');
  });
  test('an absent end beats an unknown one, and an unknown end beats a mod drop', () => {
    expect(evolutionStatus({ ...input, from: 'absent', to: 'unknown' })).toBe('absent');
    expect(evolutionStatus({ ...input, to: 'unknown' })).toBe('unknown');
    expect(evolutionStatus({ ...input, to: 'unknown', absentIn: ['red-blue'] })).toBe('unknown');
    expect(evolutionStatus({ ...input, absentIn: ['red-blue'] })).toBe('absent');
  });
  test('an edge that nothing rules out is present, and absentIn of another group does not count', () => {
    expect(evolutionStatus(input)).toBe('present');
    expect(evolutionStatus({ ...input, absentIn: ['gold-silver'] })).toBe('present');
  });
  test('evolutionAt marks each method recorded or not', () => {
    const at = evolutionAt(edge({ methods: [method(['red-blue']), method(['gold-silver'], false)] }), { mechanic: 'present', from: 'present', to: 'present', group: 'red-blue' });
    expect(at.status).toBe('present');
    expect(at.methods.map(m => m.recorded)).toEqual([true, false]);
  });
  test('presenceIn: no roster is unknown, a missing ID is absent', () => {
    expect(presenceIn(undefined, 'a')).toBe('unknown');
    expect(presenceIn({ present: ['a'], unknown: ['b'] }, 'a')).toBe('present');
    expect(presenceIn({ present: ['a'], unknown: ['b'] }, 'b')).toBe('unknown');
    expect(presenceIn({ present: ['a'] }, 'c')).toBe('absent');
  });
});

describe('mod pruning', () => {
  const mod: ModEdges = { evos: { aaa: ['bbb'] }, prevo: { ccc: 'aaa' } };
  test('an edge is dropped when evos lacks it or prevo names another forme', () => {
    expect(modDropsEdge(mod, 'aaa', 'bbb')).toBe(false);
    expect(modDropsEdge(mod, 'aaa', 'zzz')).toBe(true);
    expect(modDropsEdge(mod, 'ddd', 'ccc')).toBe(true);
    expect(modDropsEdge({ evos: {}, prevo: { ccc: 'aaa' } }, 'aaa', 'ccc')).toBe(false);
  });
  test('a forme the mod does not mention makes no claim', () => {
    expect(modDropsEdge(mod, 'eee', 'fff')).toBe(false);
  });
  test('the three pruning mods load with Showdown IDs', () => {
    const pruning = loadModPruning();
    expect(Object.keys(pruning)).toEqual([...PRUNING_GROUPS]);
    expect(pruning['legends-arceus']!.evos['pikachu']).not.toContain('raichualola');
  });
});

describe('buildEvolutions: absentIn and source errors', () => {
  const row = (over: Partial<RawEvolutionRow> & { to: string }): RawEvolutionRow => {
    const { to, ...rest } = over;
    return {
      id: 1, is_default: true, condition_expression: '', evolutiontrigger: { name: 'level-up' }, pokemonspecy: { name: to },
      required_pokemon_form: null, evolved_pokemon_form: null, versiongroup: { id: 1, name: 'red-blue' },
      min_level: 5, min_happiness: null, min_affection: null, min_beauty: null, min_damage_taken: null, min_move_count: null, min_steps: null,
      nature_bitmask: null, near_special_rock: false, needs_multiplayer: false, needs_overworld_rain: false, turn_upside_down: false,
      percentage_chance: null, relative_physical_stats: null, time_of_day: '', gender_id: null,
      ItemByHeldItemId: null, item: null, move: null, usedmove: null, type: null, TypeByPartyTypeId: null, location: null, region: null,
      PokemonspecyByPartySpeciesId: null, PokemonspecyByTradeSpeciesId: null,
      ...rest,
    } as RawEvolutionRow;
  };
  const base = (over: Partial<EvolutionInputs> = {}): EvolutionInputs => ({
    rows: [row({ to: 'bbb' }), row({ id: 2, to: 'bbb', versiongroup: { id: 2, name: 'gold-silver' } })],
    chains: [{ id: 1, item: null, pokemonspecies: [{ id: 10, name: 'aaa', evolves_from_species_id: null }, { id: 11, name: 'bbb', evolves_from_species_id: 10 }] }],
    natures: [{ id: 1, name: 'hardy' }], crosswalk: buildCrosswalk({ entries: [] }), formResolutions: {},
    species: { aaa: { formes: ['aaa'] }, bbb: { formes: ['bbb'] } } as never,
    formes: { aaa: { sourceIds: { showdown: 'aaa' } }, bbb: { sourceIds: { showdown: 'bbb' } } } as never,
    items: new Set(), moves: new Set(), types: new Set(), natureIds: new Set(['hardy']), abilities: new Set(), locations: new Set(), regions: new Set(),
    implied: Object.fromEntries(EVOLUTION_EVENTS.map(e => [e, []])), rocks: {}, formConditions: {},
    ...over,
  });

  test('absentIn lists the groups whose mod drops the edge, in game order', () => {
    const pruning = { 'brilliant-diamond-shining-pearl': { evos: { aaa: [] }, prevo: {} }, 'legends-arceus': { evos: {}, prevo: { bbb: 'zzz' } }, 'lets-go-pikachu-lets-go-eevee': { evos: { aaa: ['bbb'] }, prevo: {} } };
    const { chains } = buildEvolutions(base({ modPruning: pruning, groupOrder: { 'legends-arceus': 1, 'brilliant-diamond-shining-pearl': 2 } }));
    expect(chains.aaa!.evolutions[0]!.absentIn).toEqual(['legends-arceus', 'brilliant-diamond-shining-pearl']);
  });
  test('without mods absentIn is empty', () => {
    expect(buildEvolutions(base()).chains.aaa!.evolutions[0]!.absentIn).toEqual([]);
  });
  test('a listed source-error row is removed and noted, the other rows stay', () => {
    const key = sourceErrorKey({ forme: 'aaa' }, { forme: 'bbb' }, 'level-up', [{ kind: 'level', min: 5 }], 'gold-silver');
    const { chains, notes } = buildEvolutions(base({ sourceErrors: allowing([key]) }));
    expect(chains.aaa!.evolutions[0]!.methods[0]!.recordedIn).toEqual(['red-blue']);
    expect(notes.some(n => n.includes('known PokeAPI source error'))).toBe(true);
  });
  test('a listed row that no longer exists stays unused, so the stale check reports it', () => {
    const set = new ExceptionSet('evolution-source-errors', [{ key: 'aaa>bbb|level-up|[]|nowhere', reason: 'x', added: '2026-12-06' }]);
    buildEvolutions(base({ sourceErrors: set }));
    expect(set.stale()).toHaveLength(1);
    const found = checkStaleExceptions([set], new Map([['evolutions', {}]]));
    expect(found.map(f => f.severity)).toEqual(['error']);
    expect(found[0]!.check).toBe('evolution:source-error-stale');
  });
  test('a listed row that is used is not stale', () => {
    const key = sourceErrorKey({ forme: 'aaa' }, { forme: 'bbb' }, 'level-up', [{ kind: 'level', min: 5 }], 'gold-silver');
    const set = new ExceptionSet('evolution-source-errors', [{ key, reason: 'x', added: '2026-12-06' }]);
    buildEvolutions(base({ sourceErrors: set }));
    expect(set.stale()).toEqual([]);
  });
});

describe('checkEvolutionAbsence', () => {
  const chains = (e: Evolution): Record<string, EvolutionChain> => ({ aaa: { id: 'aaa', species: ['aaa', 'bbb'], evolutions: [e] } as never });
  test('a mod drop with a method recorded in that group fails until excused', () => {
    const dropped = edge({ absentIn: ['red-blue'] });
    const found = checkEvolutionAbsence({ chains: chains(dropped), conflicts: allowing([]) });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ severity: 'error', check: 'evolution:mod-drop' });
    expect(checkEvolutionAbsence({ chains: chains(dropped), conflicts: allowing(['evolution:aaa>bbb:absentIn:red-blue']) })).toEqual([]);
  });
  test('a mod drop in a group with no recorded method passes', () => {
    expect(checkEvolutionAbsence({ chains: chains(edge({ absentIn: ['legends-arceus'] })), conflicts: allowing([]) })).toEqual([]);
  });
  test('a method naming an absent item fails, an unknown or present one passes, and an excuse clears it', () => {
    const withItem = edge({ methods: [{ event: 'use-item', conditions: [{ kind: 'useItem', item: 'fire-stone' }], recordedIn: ['red-blue'], isDefault: true }] as never });
    const roster = (r: { present?: string[]; unknown?: string[] }) => ({ presence: { 'red-blue': { items: r } } as never, conflicts: allowing([]) });
    const found = checkEvolutionAbsence({ chains: chains(withItem), ...roster({ present: ['leftovers'] }) });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ severity: 'error', check: 'evolution:absent-reference' });
    expect(checkEvolutionAbsence({ chains: chains(withItem), ...roster({ present: ['fire-stone'] }) })).toEqual([]);
    expect(checkEvolutionAbsence({ chains: chains(withItem), ...roster({ unknown: ['fire-stone'] }) })).toEqual([]);
    expect(checkEvolutionAbsence({ chains: chains(withItem), presence: { 'red-blue': { items: { present: [] } } } as never, conflicts: allowing(['evolution:aaa>bbb:ref.item.fire-stone:red-blue']) })).toEqual([]);
  });
  test('a group with no roster for the kind says nothing', () => {
    const withItem = edge({ methods: [{ event: 'use-item', conditions: [{ kind: 'useItem', item: 'fire-stone' }], recordedIn: ['red-blue'], isDefault: true }] as never });
    expect(checkEvolutionAbsence({ chains: chains(withItem), conflicts: allowing([]) })).toEqual([]);
  });
});
