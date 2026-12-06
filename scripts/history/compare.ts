import { isDeepStrictEqual } from 'node:util';
import { Dex } from '@pkmn/dex';
import { hasPower } from '@build/moves';
import { toId } from '../ids/toId.ts';
import type { RawGameVersion } from '../pipeline/rawTypes';
import type { SourceIds } from '../ids/sourceIds.ts';
import { loadBase, type Base } from './base';
import type { Comparison, ConflictKind } from './conflicts';
import type { SimulatorDevices } from './devices';
import { GranularityRecord } from './granularity';
import { REFERENCE_GROUPS, type HistoryGroup } from './groups';
import { PKMN_MODS, type ModEntry } from './mods';
import { differenceFromReference, resolveAt } from './pokeapiDifference';
import { efficacyAt, historyGroups, moveHistories, pastStats, pokemonValues, type MoveValues } from './pokeapiRows';
import { resolveValue } from './resolve';
import { ZA_GROUPS, ZA_SOURCE, type ZaMod } from './zaMod';

interface Record_ {
  id: string;
  introducedIn: number;
  sourceIds: SourceIds;
}

export interface HistoryInput {
  games: readonly RawGameVersion[];
  moves: Readonly<Record<string, Record_>>;
  formes: Readonly<Record<string, Record_>>;
  species: Readonly<Record<string, Record_ & { eggGroups: readonly string[] }>>;
  types: Readonly<Record<string, Record_>>;
  abilities: Readonly<Record<string, Record_>>;
  pokeapi: {
    pokemon: readonly { name: string; pokemonstats: readonly { base_stat: number; stat: { name: string } }[] }[];
    moveValues: Parameters<typeof moveHistories>[0];
    moveChanges: Parameters<typeof moveHistories>[1];
    pokemonTraits: Parameters<typeof pokemonValues>[0];
    statPast: Parameters<typeof pastStats>[0];
    typePast: Parameters<typeof pokemonValues>[1];
    abilityPast: Parameters<typeof pokemonValues>[2];
    efficacy: Parameters<typeof efficacyAt>[0];
    efficacyPast: Parameters<typeof efficacyAt>[1];
  };
  za: ZaMod;
  devices: SimulatorDevices;
}

/** Resolved values by kind, then entity id, then version group, then field path. */
export type HistoryValues = Partial<Record<ConflictKind, Record<string, Record<string, Record<string, unknown>>>>>;

export interface HistoryResult {
  values: HistoryValues;
  comparisons: Comparison[];
  granularity: GranularityRecord;
}

type Fields = Record<string, unknown>;

interface Layers {
  kind: ConflictKind;
  id: string;
  group: HistoryGroup;
  base: Fields;
  /** PokeAPI at the group, where it differs from the reference group. */
  difference?: Fields;
  /** PokeAPI at the group. Set only at a reference group, where it is compared with the base. */
  reference?: Fields;
  mod?: { source: string; values: Fields };
}

const STATS = { hp: 'hp', atk: 'attack', def: 'defense', spa: 'special-attack', spd: 'special-defense', spe: 'speed' } as const;
const MULTIPLIER: Readonly<Record<number, number>> = { 0: 1, 1: 2, 2: 0.5, 3: 0 };

/** Drops unset fields, so a missing value on either side is never compared. */
const defined = (fields: Fields): Fields => Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));

export function resolveHistory(input: HistoryInput): HistoryResult {
  const { devices } = input;
  const groups = historyGroups(input.games);
  const granularity = new GranularityRecord();
  const comparisons: Comparison[] = [];
  const values: HistoryValues = {};

  function apply({ kind, id, group, base, difference, reference, mod }: Layers): void {
    const out: Fields = {};
    for (const [fieldPath, value] of Object.entries(base)) {
      const place = { kind, id, fieldPath, versionGroup: group.id };
      if (reference && fieldPath in reference && !isDeepStrictEqual(reference[fieldPath], value)) {
        comparisons.push({ ...place, a: { source: '@pkmn', value }, b: { source: 'pokeapi', value: reference[fieldPath] } });
      }
      const resolved = resolveValue<unknown>({
        ...place,
        base: value,
        ...(difference && fieldPath in difference ? { difference: { value: difference[fieldPath] } } : {}),
        ...(mod && fieldPath in mod.values ? { mod: { source: mod.source, value: mod.values[fieldPath] } } : {}),
      }, granularity);
      if (resolved.comparison) comparisons.push(resolved.comparison);
      out[fieldPath] = resolved.value;
    }
    ((values[kind] ??= {})[id] ??= {})[group.id] = out;
  }

  const bases = new Map<number, Base>();
  const baseOf = (generation: number) => bases.get(generation) ?? bases.set(generation, loadBase(generation)).get(generation)!;
  const isReference = (group: HistoryGroup) => REFERENCE_GROUPS[group.generation] === group.id;
  const modOf = (group: HistoryGroup, table: (data: (typeof PKMN_MODS)[string]['data']) => ModEntry | undefined) => {
    const mod = PKMN_MODS[group.id];
    const entry = mod && table(mod.data);
    return entry ? { source: mod.id, entry } : undefined;
  };

  const abilityIds = new Map(Object.values(input.abilities).flatMap(a => (a.sourceIds.pokeapi ? [[a.sourceIds.pokeapi, a.id] as const] : [])));
  const histories = moveHistories(input.pokeapi.moveValues, input.pokeapi.moveChanges);
  const priorities = new Map(input.pokeapi.moveValues.map(m => [m.name, m.priority]));
  const traits = pokemonValues(input.pokeapi.pokemonTraits, input.pokeapi.typePast, input.pokeapi.abilityPast);
  const statsAt = pastStats(input.pokeapi.statPast);
  const currentStats = new Map(input.pokeapi.pokemon.map(p => [p.name, Object.fromEntries(p.pokemonstats.map(s => [s.stat.name, s.base_stat]))]));

  /** PokeAPI holds `null` where a move has no number: no power, or no accuracy check. */
  const pokeapiMove = (v: Partial<MoveValues>): Fields => defined({
    ...('power' in v ? { power: v.power } : {}),
    ...(v.pp != null ? { pp: v.pp } : {}),
    ...('accuracy' in v ? { accuracy: v.accuracy ?? 'always' } : {}),
    type: v.type,
  });

  for (const group of groups.values()) {
    const base = baseOf(group.generation);
    const generation = Dex.forGen(group.generation as Parameters<typeof Dex.forGen>[0]);

    for (const record of Object.values(input.moves)) {
      const showdown = record.sourceIds.showdown;
      if (!showdown) continue;
      if (generation.moves.get(showdown).isNonstandard === 'Future') devices.future(record.id, group.generation);
      const move = record.introducedIn <= group.generation ? base.move(showdown) : undefined;
      if (!move) continue;
      const history = histories.get(record.sourceIds.pokeapi ?? '');
      const mod = modOf(group, data => data.Moves?.[showdown]);
      const entry = mod?.entry as { basePower?: number; pp?: number; accuracy?: number | true; type?: string; priority?: number } | undefined;
      const type = (name: string) => toId(devices.moveType(record.id, group.generation, name));
      const atReference = isReference(group) && history ? resolveAt(history.current, history.rows, group.id, groups) : undefined;
      const priority = priorities.get(record.sourceIds.pokeapi ?? '');
      apply({
        kind: 'move', id: record.id, group,
        base: {
          power: hasPower(move) ? move.basePower : null,
          pp: move.pp,
          accuracy: devices.accuracy(record.id, group.generation, move.accuracy),
          type: type(move.type),
          priority: move.priority,
        },
        ...(history ? { difference: pokeapiMove(differenceFromReference(history.current, history.rows, group.id, groups)) } : {}),
        // PokeAPI keeps no priority history, so priority is compared at scarlet-violet only.
        ...(atReference ? { reference: defined({ ...pokeapiMove(atReference), priority: group.id === 'scarlet-violet' ? priority ?? undefined : undefined }) } : {}),
        ...(mod && entry ? { mod: { source: mod.source, values: defined({
          power: entry.basePower === undefined ? undefined : entry.basePower > 0 ? entry.basePower : null,
          pp: entry.pp,
          accuracy: entry.accuracy === undefined ? undefined : devices.accuracy(record.id, group.generation, entry.accuracy),
          type: entry.type === undefined ? undefined : type(entry.type),
          priority: entry.priority,
        }) } } : {}),
      });
    }

    for (const record of Object.values(input.formes)) {
      const showdown = record.sourceIds.showdown;
      if (!showdown) continue;
      const forme = record.introducedIn <= group.generation ? base.species(showdown) : undefined;
      if (!forme) continue;
      const name = record.sourceIds.pokeapi;
      const here = name ? traits(name, group.generation) : undefined;
      const referenceGroup = groups.get(REFERENCE_GROUPS[group.generation]!)!;
      const abilityId = (ability: string) => abilityIds.get(ability) ?? ability;
      const pokeapi = (at: NonNullable<typeof here>, stats: Record<string, number>): Fields => defined({
        types: at.types,
        ...Object.fromEntries(Object.entries(STATS).map(([key, stat]) => [`baseStats.${key}`, stats[stat]])),
        // Abilities start in Gen 3 and hidden abilities in Gen 5. PokeAPI slot 3 is the hidden one.
        ...(group.generation >= 3 ? { 'abilities.0': at.abilities[1] && abilityId(at.abilities[1]), 'abilities.1': at.abilities[2] && abilityId(at.abilities[2]) } : {}),
        ...(group.generation >= 5 ? { 'abilities.H': at.abilities[3] && abilityId(at.abilities[3]) } : {}),
      });
      const shaped = (types: readonly string[] | undefined, stats: Partial<Record<string, number>> | undefined, abilities: Partial<Record<string, string>> | undefined): Fields => defined({
        types: types?.map(toId),
        ...Object.fromEntries(Object.keys(STATS).map(key => [`baseStats.${key}`, stats?.[key]])),
        ...(group.generation >= 3 ? { 'abilities.0': abilities?.['0'] && toId(abilities['0']), 'abilities.1': abilities?.['1'] && toId(abilities['1']) } : {}),
        ...(group.generation >= 5 ? { 'abilities.H': abilities?.H && toId(abilities.H) } : {}),
      });
      const mod = modOf(group, data => (data.Species ?? data.Pokedex)?.[showdown]);
      const entry = mod?.entry as { types?: string[]; baseStats?: Record<string, number>; abilities?: Record<string, string> } | undefined;
      const za = (ZA_GROUPS as readonly string[]).includes(group.id) ? input.za.baseStats.get(showdown) : undefined;
      const modValues = za ? { source: ZA_SOURCE, values: shaped(undefined, za, undefined) }
        : mod && entry ? { source: mod.source, values: shaped(entry.types, entry.baseStats, entry.abilities) } : undefined;
      const fields = shaped(forme.types, forme.baseStats, forme.abilities as unknown as Partial<Record<string, string>>);
      let difference: Fields | undefined;
      let reference: Fields | undefined;
      const current = currentStats.get(name ?? '');
      if (name && here && current) {
        const there = traits(name, referenceGroup.generation)!;
        const now = pokeapi(here, statsAt(name, current, group.generation));
        // PokeAPI's pokemon history is per generation, so a group never differs from its reference group.
        const then = pokeapi(there, statsAt(name, current, referenceGroup.generation));
        difference = Object.fromEntries(Object.entries(now).filter(([k, v]) => !isDeepStrictEqual(v, then[k])));
        if (isReference(group)) reference = now;
      }
      apply({ kind: 'forme', id: record.id, group, base: fields, ...(difference ? { difference } : {}), ...(reference ? { reference } : {}), ...(modValues ? { mod: modValues } : {}) });
    }

    const attackers = Object.values(input.types).filter(t => t.introducedIn <= group.generation && base.type(t.id));
    const chart = efficacyAt(input.pokeapi.efficacy, input.pokeapi.efficacyPast, group.generation);
    for (const target of attackers) {
      const held = base.type(target.id)!.damageTaken as Record<string, number>;
      const fields: Fields = {};
      const pokeapi: Fields = {};
      for (const attacker of attackers) {
        const code = held[generation.types.get(attacker.id).name];
        if (code !== undefined) fields[`damageTaken.${attacker.id}`] = MULTIPLIER[code];
        const factor = chart.get(`${attacker.id}:${target.id}`);
        if (factor !== undefined) pokeapi[`damageTaken.${attacker.id}`] = factor / 100;
      }
      apply({ kind: 'type', id: target.id, group, base: fields, ...(isReference(group) ? { reference: pokeapi } : {}) });
    }
  }

  const scarletViolet = groups.get('scarlet-violet')!;
  for (const record of Object.values(input.species)) {
    const species = baseOf(scarletViolet.generation).species(record.sourceIds.showdown ?? record.id);
    if (!species) continue;
    const pkmn = species.eggGroups.map(toId).sort();
    const pokeapi = [...record.eggGroups].sort();
    if (!isDeepStrictEqual(pkmn, pokeapi)) {
      comparisons.push({ kind: 'species', id: record.id, fieldPath: 'eggGroups', versionGroup: scarletViolet.id, a: { source: '@pkmn', value: pkmn }, b: { source: 'pokeapi', value: pokeapi } });
    }
  }

  return { values, comparisons, granularity };
}
