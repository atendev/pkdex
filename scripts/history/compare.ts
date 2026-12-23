import { isDeepStrictEqual } from 'node:util';
import { Generations } from '@pkmn/data';
import { Dex } from '@pkmn/dex';
import { hasPower } from '@build/moves';
import { UNKNOWN_GENERATIONS, UNKNOWN_TYPE as UNKNOWN_BASE } from '../build/types.ts';
import { toId } from '../ids/toId.ts';
import type { RawGameVersion } from '../pipeline/rawTypes';
import type { SourceIds } from '../ids/sourceIds.ts';
import { loadBase, type Base } from './base';
import { hasOverlayPlace, type Rosters } from './entityGate';
import { overrideKey, type Comparison, type ConflictKey, type ConflictKind } from './conflicts';
import type { SimulatorDevices } from './devices';
import { GranularityRecord } from './granularity';
import { REFERENCE_GROUPS, type HistoryGroup } from './groups';
import { PKMN_MODS, type ModEntry } from './mods';
import { differenceFromReference, resolveAt } from './pokeapiDifference';
import { efficacyAt, historyGroups, moveHistories, pastEfforts, pastStats, pokemonValues, type MoveValues } from './pokeapiRows';
import { resolveValue } from './resolve';
import type { MoveTargets } from './targets';
import { ZA_GROUPS, ZA_SOURCE, type ZaMod } from './zaMod';
import { abilitySlots, ZA_TEXTPORT_NAME, type ZaTextport } from './zaTextport';
import { isMissing } from '../../src/missing.ts';
import { abilitySlots as pkhexSlots, GAME_GROUPS, PKHEX_NAME, type Pkhex, type PkhexForme } from './pkhex';
import type { Almars } from './almars';
import type { Pret } from './pret';
import { abilitySlots as xdSlots, XD_GROUP, XDCODE_NAME, type XdCode } from './xdCode';

interface Record_ {
  id: string;
  introducedIn: number;
  sourceIds: SourceIds;
}

export interface HistoryInput {
  games: readonly RawGameVersion[];
  moves: Readonly<Record<string, Record_ & { num?: unknown }>>;
  formes: Readonly<Record<string, Record_ & { types?: readonly string[]; baseStats?: Partial<Record<string, unknown>>; abilities?: Partial<Record<string, unknown>>; baseExperience?: unknown; height?: unknown; weight?: unknown }>>;
  species: Readonly<Record<string, Record_ & { num?: unknown; eggGroups: readonly string[]; formes?: readonly string[]; catchRate?: unknown; baseFriendship?: unknown; growthRate?: unknown; hatchCycles?: unknown; genderRatio?: unknown }>>;
  types: Readonly<Record<string, Record_>>;
  abilities: Readonly<Record<string, Record_ & { num?: unknown }>>;
  pokeapi: {
    pokemon: readonly { name: string; pokemonstats: readonly { base_stat: number; effort?: number; stat: { name: string } }[] }[];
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
  /** The Legends: Z-A datamine. It lays its values over the Z-A and Mega Dimension groups. */
  zat?: ZaTextport;
  /** The PKHeX personal tables. A group with a table is compared with them, and the tables win (ADR 0005). */
  pkhex?: Pkhex;
  /** The XD tables. XD's group is compared with them, and they win (ADR 0005). */
  xd?: XdCode;
  /** Almar's lists of Colosseum, which give its base experience, base friendship and catch rate. */
  almars?: Pick<Almars, 'colosseumSpecies'>;
  /** The pret tables, which give Generation 2's base friendship. */
  pret?: Pick<Pret, 'baseFriendship'>;
  /** Each version group's mechanic states. */
  mechanics?: Readonly<Record<string, { abilities?: string; effortYield?: string }>>;
  /** The presence rosters, which say whether a table's row is for a forme the group has. */
  rosters?: Rosters;
  devices: SimulatorDevices;
  targets: MoveTargets;
  /** Places where a conflict entry names PokeAPI the winner, from `pokeapiOverrides`. */
  overrides?: ReadonlySet<string>;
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
  /** A table that wins over every layer. Its values are compared with the resolved ones and never change them here. */
  datamine?: { source: string; values: Fields };
}

/** A PKHeX or XD row, which differ in how many ability slots they hold. */
type TableRow = Partial<Omit<PkhexForme, 'abilityNumbers'>> & { abilityNumbers?: readonly number[] };
/** The fields a game takes straight from its own table's row, which no layer of the resolver notes. */
const SPECIES_ROW_FIELDS = ['catchRate', 'baseFriendship', 'growthRate', 'hatchCycles', 'genderRatio', 'eggGroups'] as const;
const FORME_ROW_FIELDS = ['types', 'baseStats', 'baseExperience', 'height', 'weight'] as const;

const STATS = { hp: 'hp', atk: 'attack', def: 'defense', spa: 'special-attack', spd: 'special-defense', spe: 'speed' } as const;
const SLOTS = ['0', '1', 'H'] as const;
const MULTIPLIER: Readonly<Record<number, number>> = { 0: 1, 1: 2, 2: 0.5, 3: 0 };
/** Abilities start in generation 3 and hidden abilities in generation 5. */
const slotsAt = (generation: number) => SLOTS.filter(slot => generation >= (slot === 'H' ? 5 : 3));
/** The `???` type, which only `@pkmn/data` holds. */
const UNKNOWN_TYPE = { id: UNKNOWN_BASE.id, name: UNKNOWN_BASE.name, generations: UNKNOWN_GENERATIONS };

/** Drops unset fields, so a missing value on either side is never compared. */
const defined = (fields: Fields): Fields => Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));

export function resolveHistory(input: HistoryInput): HistoryResult {
  const { devices } = input;
  const groups = historyGroups(input.games);
  const granularity = new GranularityRecord();
  const comparisons: Comparison[] = [];
  const values: HistoryValues = {};
  const overrides = input.overrides ?? new Set<string>();
  /** PokeAPI's reference-group value for each overridden place, filled as the reference group is read. */
  const overrideValues = new Map<string, unknown>();
  /** Overridden fields, resolved after every group is read, because a generation's reference group can come last. */
  const swaps: { place: string; layers: Parameters<typeof resolveValue<unknown>>[0]; out: Fields }[] = [];

  /** A table's values to compare with the resolved ones once every override has been applied. `against` names the layer that gave the resolved value. */
  const tableChecks: { place: ConflictKey; out: Fields; source: string; value: unknown; against: string }[] = [];

  function apply({ kind, id, group, base, difference, reference, mod, datamine }: Layers): void {
    const out: Fields = {};
    for (const [fieldPath, value] of Object.entries(base)) {
      const place = { kind, id, fieldPath, versionGroup: group.id };
      if (reference && fieldPath in reference && !isDeepStrictEqual(reference[fieldPath], value)) {
        comparisons.push({ ...place, a: { source: '@pkmn', value }, b: { source: 'pokeapi', value: reference[fieldPath] } });
      }
      const modValue = mod && fieldPath in mod.values ? mod.values[fieldPath] : undefined;
      if (modValue !== undefined && reference && fieldPath in reference && !isDeepStrictEqual(reference[fieldPath], modValue)) {
        comparisons.push({ ...place, a: { source: mod!.source, value: modValue }, b: { source: 'pokeapi', value: reference[fieldPath] } });
      }
      const layers = {
        ...place,
        base: value,
        ...(difference && fieldPath in difference ? { difference: { value: difference[fieldPath] } } : {}),
        ...(mod && fieldPath in mod.values ? { mod: { source: mod.source, value: mod.values[fieldPath] } } : {}),
      };
      const resolved = resolveValue<unknown>(layers, granularity);
      if (resolved.comparison) comparisons.push(resolved.comparison);
      out[fieldPath] = resolved.value;
      const swap = overrideKey(kind, id, fieldPath, group.generation);
      if (datamine && fieldPath in datamine.values && datamine.values[fieldPath] !== undefined) {
        tableChecks.push({ place, out, source: datamine.source, value: datamine.values[fieldPath], against: overrides.has(swap) ? 'pokeapi' : mod ? mod.source : difference ? 'pokeapi' : '@pkmn' });
      }
      if (overrides.has(swap)) {
        // The comparison above still ran on `@pkmn`'s value, so an override stays live until the sources agree.
        if (reference && fieldPath in reference) overrideValues.set(swap, reference[fieldPath]);
        swaps.push({ place: swap, layers, out });
      }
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

  const abilityByNumber = new Map(Object.values(input.abilities).flatMap(a => (typeof a.num === 'number' ? [[a.num, a.id] as const] : [])));
  const abilityIds = new Map(Object.values(input.abilities).flatMap(a => (a.sourceIds.pokeapi ? [[a.sourceIds.pokeapi, a.id] as const] : [])));
  const histories = moveHistories(input.pokeapi.moveValues, input.pokeapi.moveChanges);
  const moveRows = new Map(input.pokeapi.moveValues.map(m => [m.name, m]));
  const traits = pokemonValues(input.pokeapi.pokemonTraits, input.pokeapi.typePast, input.pokeapi.abilityPast);
  const statsAt = pastStats(input.pokeapi.statPast);
  const currentStats = new Map(input.pokeapi.pokemon.map(p => [p.name, Object.fromEntries(p.pokemonstats.map(s => [s.stat.name, s.base_stat]))]));

  /**
   * PokeAPI holds `null` where a move has no number, and also writes power 0 or 1 and accuracy 0 for that.
   * Its power for a Max or generic Z placeholder is filler, so it is left out.
   */
  const pokeapiMove = (placeholder: boolean) => (v: MoveValues): Fields => defined({
    power: placeholder ? undefined : v.power === 0 || v.power === 1 ? null : v.power,
    pp: v.pp ?? undefined,
    accuracy: v.accuracy || 'always',
    type: v.type,
  });
  const withData = new Generations(Dex);
  const placed = (record: { id: string; introducedIn: number }, group: HistoryGroup) => hasOverlayPlace(record, group.generation, input.rosters?.[group.id]?.formes);
  const efforts = pastEfforts(input.pokeapi.statPast);
  const currentEfforts = new Map(input.pokeapi.pokemon.map(p => [p.name, p.pokemonstats.map(s => ({ base_stat: s.base_stat, effort: s.effort ?? 0, stat: s.stat }))]));
  /** The fields a table holds that no layer resolves: effort points everywhere, and at the snapshot's own group the snapshot's other fields. */
  function compareTableFields(record: HistoryInput['formes'][string], group: HistoryGroup, row: NonNullable<ReturnType<Pkhex['forme']>>, name: string | undefined): void {
    const push = (fieldPath: string, value: unknown, held: unknown, against: string) => {
      if (value !== undefined && !isDeepStrictEqual(value, held)) comparisons.push({ kind: 'forme', id: record.id, fieldPath, versionGroup: group.id, a: { source: PKHEX_NAME, value }, b: { source: against, value: held } });
    };
    // The table of a game with DLC groups serves them all, so its effort points are compared once, at the first group.
    if (row.evYield && name && input.mechanics?.[group.id]?.effortYield === 'present' && group.id === GAME_GROUPS[row.game][0]) {
      const held = efforts(name, currentEfforts.get(name) ?? [], group.generation);
      if (Object.values(held).some(effort => effort > 0)) {
        for (const [key, stat] of Object.entries(STATS)) push(`evYield.${key}`, (row.evYield as Record<string, number>)[key] ?? 0, held[stat] ?? 0, 'pokeapi');
      }
    }
    if (group.id !== 'scarlet-violet') return;
    for (const field of ['baseExperience', 'height', 'weight'] as const) {
      const held = record[field];
      // A marker in the snapshot holds no value to disagree with, and the table fills it.
      if (!isMissing(held)) push(field, row[field], held, 'pokeapi');
    }
  }

  function noteRow(kind: 'species' | 'forme', fields: readonly (keyof PkhexForme)[], row: TableRow, group: HistoryGroup): void {
    for (const field of fields) if (row[field] !== undefined) granularity.note(`${kind}.${field}`, group.id);
  }

  for (const group of groups.values()) {
    const base = baseOf(group.generation);
    const generation = Dex.forGen(group.generation as Parameters<typeof Dex.forGen>[0]);
    const zat = (ZA_GROUPS as readonly string[]).includes(group.id) ? input.zat : undefined;

    for (const record of Object.values(input.moves)) {
      const showdown = record.sourceIds.showdown;
      if (!showdown) continue;
      if (generation.moves.get(showdown).isNonstandard === 'Future') devices.future(record.id, group.generation);
      const move = record.introducedIn <= group.generation ? base.move(showdown) : undefined;
      if (!move) continue;
      const history = histories.get(record.sourceIds.pokeapi ?? '');
      const mod = modOf(group, data => data.Moves?.[showdown]);
      const zatMove = zat && typeof record.num === 'number' ? zat.move(record.num) : undefined;
      const entry = mod?.entry as { basePower?: number; pp?: number; accuracy?: number | true; type?: string; priority?: number; category?: string; target?: string } | undefined;
      // XD's table is read for its own group only. It never reads a field PokeAPI keeps no history of, such as the target.
      const xdMove = group.id === XD_GROUP ? input.xd?.move(record.id) : undefined;
      const type = (name: string) => toId(devices.moveType(record.id, group.generation, name));
      const placeholder = Boolean(move.isMax || (move.isZ && move.basePower === 1));
      const power = (basePower: number) => (basePower > 0 ? devices.power(record.id, group.generation, basePower) : null);
      const read = pokeapiMove(placeholder);
      const atReference = isReference(group) && history ? read(resolveAt(history.current, history.rows, group.id, groups)) : undefined;
      /** PokeAPI keeps no history of priority, category or target, so they are compared at scarlet-violet only. */
      const unversioned = (): Fields => {
        const now = moveRows.get(record.sourceIds.pokeapi ?? '');
        return defined({
          priority: now?.priority ?? undefined,
          category: now?.movedamageclass?.name,
          target: now?.movetarget ? input.targets.read(now.movetarget.name, move.target) : undefined,
        });
      };
      apply({
        kind: 'move', id: record.id, group,
        base: {
          power: hasPower(move) ? power(move.basePower) : null,
          pp: move.pp,
          accuracy: devices.accuracy(record.id, group.generation, move.accuracy),
          type: type(move.type),
          priority: move.priority,
          category: move.category.toLowerCase(),
          target: move.target,
        },
        ...(history ? { difference: differenceFromReference(history.current, history.rows, group.id, groups, read) } : {}),
        ...(atReference ? { reference: { ...atReference, ...(group.id === 'scarlet-violet' ? unversioned() : {}) } } : {}),
        ...(xdMove ? { datamine: { source: XDCODE_NAME, values: { power: xdMove.power, pp: xdMove.pp, accuracy: xdMove.accuracy, type: xdMove.type, priority: xdMove.priority } } } : {}),
        ...(zatMove ? { mod: { source: ZA_TEXTPORT_NAME, values: { power: zatMove.power, type: zatMove.type } } } : {}),
        ...(!zatMove && mod && entry ? { mod: { source: mod.source, values: defined({
          power: entry.basePower === undefined || placeholder ? undefined : power(entry.basePower),
          pp: entry.pp,
          accuracy: entry.accuracy === undefined ? undefined : devices.accuracy(record.id, group.generation, entry.accuracy),
          type: entry.type === undefined ? undefined : type(entry.type),
          priority: entry.priority,
          category: entry.category?.toLowerCase(),
          target: entry.target,
        }) } } : {}),
      });
    }

    for (const record of Object.values(input.formes)) {
      const showdown = record.sourceIds.showdown;
      if (!showdown) continue;
      const zatForme = zat?.forme(record.id);
      const forme = record.introducedIn <= group.generation ? base.species(showdown) : undefined;
      const pkRow = placed(record, group) ? input.pkhex?.forme(record.id, group.id) : undefined;
      const xdRow = group.id === XD_GROUP && placed(record, group) ? input.xd?.forme(record.id) : undefined;
      if (!forme && !zatForme && !pkRow && !xdRow) continue;
      const name = record.sourceIds.pokeapi;
      const abilityId = (ability: string) => abilityIds.get(ability) ?? ability;
      /** An absent slot is `null`, so a slot one side lacks is still compared and can be removed. */
      const slots = (held: (slot: (typeof SLOTS)[number]) => string | undefined): Fields =>
        Object.fromEntries(slotsAt(group.generation).map(slot => [`abilities.${slot}`, held(slot) ?? null]));
      const shaped = (types: readonly string[] | undefined, stats: Partial<Record<string, number>> | undefined, abilities: Partial<Record<string, string>> | undefined): Fields => defined({
        types: types?.map(toId),
        ...Object.fromEntries(Object.keys(STATS).map(key => [`baseStats.${key}`, stats?.[key]])),
        ...(abilities ? slots(slot => abilities[slot] && toId(abilities[slot])) : {}),
      });
      const mod = modOf(group, data => (data.Species ?? data.Pokedex)?.[showdown]);
      const entry = mod?.entry as { types?: string[]; baseStats?: Record<string, number>; abilities?: Record<string, string> } | undefined;
      const za = (ZA_GROUPS as readonly string[]).includes(group.id) ? input.za.baseStats.get(showdown) : undefined;
      // The datamine lays its row over the group's other sources. It also reads a forme the generation's `@pkmn` entry lacks.
      const zatSlots = zatForme && abilitySlots(zatForme, number => abilityByNumber.get(number));
      const zatValues = zatForme ? { source: ZA_TEXTPORT_NAME, values: shaped(zatForme.types, zatForme.baseStats, zatSlots) } : undefined;
      if (zatForme && za) {
        for (const stat of Object.keys(STATS) as (keyof typeof STATS)[]) {
          if (za[stat] !== zatForme.baseStats[stat]) comparisons.push({ kind: 'forme', id: record.id, fieldPath: `baseStats.${stat}`, versionGroup: group.id, a: { source: ZA_TEXTPORT_NAME, value: zatForme.baseStats[stat] }, b: { source: ZA_SOURCE, value: za[stat] } });
        }
      }
      if (zatForme && !forme) {
        // No `@pkmn` entry, so the snapshot (PokeAPI) is the one other source for a forme only Z-A has.
        const held = shaped(record.types, record.baseStats as Partial<Record<string, number>>, undefined);
        for (const [fieldPath, value] of Object.entries(zatValues!.values)) {
          if (fieldPath in held && !isDeepStrictEqual(held[fieldPath], value)) comparisons.push({ kind: 'forme', id: record.id, fieldPath, versionGroup: group.id, a: { source: ZA_TEXTPORT_NAME, value }, b: { source: 'pokeapi', value: held[fieldPath] } });
        }
      }
      const modValues = zatValues ?? (za ? { source: ZA_SOURCE, values: shaped(undefined, za, undefined) }
        : mod && entry ? { source: mod.source, values: shaped(entry.types, entry.baseStats, entry.abilities) } : undefined);
      // `@pkmn` lists some abilities of later generations in the slots of older species.
      const released = forme ? Object.fromEntries(Object.entries(forme.abilities as unknown as Record<string, string>).filter(([, ability]) => {
        const found = generation.abilities.get(ability);
        return found.isNonstandard !== 'Future' && found.gen <= group.generation;
      })) : (record.abilities ?? {}) as Record<string, string>;
      // PokeAPI's pokemon history is per generation, so a group never differs from its reference group.
      let reference: Fields | undefined;
      const current = currentStats.get(name ?? '');
      const at = name && isReference(group) ? traits(name, group.generation) : undefined;
      if (name && at && current) {
        const stats = statsAt(name, current, group.generation);
        reference = defined({
          types: at.types,
          ...Object.fromEntries(Object.entries(STATS).map(([key, stat]) => [`baseStats.${key}`, stats[stat]])),
          // PokeAPI slot 3 is the hidden one. A pokemon it lists no ability for is not compared.
          ...(Object.keys(at.abilities).length ? slots(slot => {
            const ability = at.abilities[slot === 'H' ? 3 : Number(slot) + 1];
            return ability && abilityId(ability);
          }) : {}),
        });
      }
      const baseFields = forme ? shaped(forme.types, forme.baseStats, released) : shaped(record.types, record.baseStats as Partial<Record<string, number>>, released);
      // A game whose abilities no source settles ships markers, so there is nothing for the table to disagree with.
      const pkSlots = pkRow && input.mechanics?.[group.id]?.abilities === 'present' ? pkhexSlots(pkRow, input.pkhex!.abilities) : undefined;
      const xdSlotsRead = xdRow && input.mechanics?.[group.id]?.abilities === 'present' ? xdSlots(xdRow, input.xd!.abilities) : undefined;
      const datamine = pkRow ? { source: PKHEX_NAME, values: shaped(pkRow.types, pkRow.baseStats, pkSlots) }
        : xdRow ? { source: XDCODE_NAME, values: shaped(xdRow.types, xdRow.baseStats, xdSlotsRead) } : undefined;
      apply({ kind: 'forme', id: record.id, group, base: baseFields, ...(reference ? { reference } : {}), ...(modValues ? { mod: modValues } : {}), ...(datamine ? { datamine } : {}) });
      if (pkRow) compareTableFields(record, group, pkRow, name);
      const tableRow: TableRow | undefined = pkRow ?? xdRow;
      if (tableRow) {
        noteRow('forme', FORME_ROW_FIELDS, tableRow, group);
        if (tableRow.abilityNumbers && input.mechanics?.[group.id]?.abilities !== 'absent') granularity.note('forme.abilities', group.id);
        if (tableRow.evYield && Object.keys(tableRow.evYield).length) granularity.note('forme.evYield', group.id);
      }
    }

    if (input.pret?.baseFriendship(group.id) !== undefined) granularity.note('species.baseFriendship', group.id);

    for (const record of Object.values(input.species)) {
      const showdown = record.sourceIds.showdown ?? record.id;
      const pkRow = input.pkhex?.speciesRow(record.formes ?? [], group.id, id => input.formes[id] !== undefined && placed(input.formes[id]!, group));
      if (pkRow && group.id === 'scarlet-violet') {
        for (const field of ['catchRate', 'baseFriendship', 'growthRate', 'hatchCycles', 'genderRatio'] as const) {
          const value = pkRow[field];
          if (value !== undefined && !isDeepStrictEqual(value, record[field])) comparisons.push({ kind: 'species', id: record.id, fieldPath: field, versionGroup: group.id, a: { source: PKHEX_NAME, value }, b: { source: 'pokeapi', value: record[field] } });
        }
      }
      const xdRow = group.id === XD_GROUP ? input.xd?.speciesRow(record.formes ?? [], id => input.formes[id] !== undefined && placed(input.formes[id]!, group)) : undefined;
      const tableRow: TableRow | undefined = pkRow ?? xdRow;
      if (tableRow) noteRow('species', SPECIES_ROW_FIELDS, tableRow, group);
      // Egg groups exist from generation 2. PokeAPI keeps no history of them, so they are compared at scarlet-violet only.
      if (group.generation < 2) continue;
      const species = record.introducedIn <= group.generation ? base.species(showdown) : undefined;
      if (!species) continue;
      if (group.id === 'colosseum' && typeof record.num === 'number' && input.almars?.colosseumSpecies(record.num)) {
        for (const field of ['species.catchRate', 'species.baseFriendship', 'forme.baseExperience']) granularity.note(field, group.id);
      }
      const mod = modOf(group, data => (data.Species ?? data.Pokedex)?.[showdown]);
      const eggGroups = (mod?.entry as { eggGroups?: string[] } | undefined)?.eggGroups;
      const sorted = (names: readonly string[]) => names.map(toId).sort();
      // A species' egg groups are those of its default forme: some other formes of the dump carry others (Greninja's Battle Bond, a Mega).
      const zatEggs = zat && record.formes?.[0] ? zat.forme(record.formes[0])?.eggGroups : undefined;
      apply({
        kind: 'species', id: record.id, group,
        base: { eggGroups: sorted(species.eggGroups) },
        ...(group.id === 'scarlet-violet' ? { reference: { eggGroups: [...record.eggGroups].sort() } } : {}),
        ...(zatEggs ? { mod: { source: ZA_TEXTPORT_NAME, values: { eggGroups: sorted(zatEggs) } } }
          : mod && eggGroups ? { mod: { source: mod.source, values: { eggGroups: sorted(eggGroups) } } } : {}),
        ...(pkRow?.eggGroups ? { datamine: { source: PKHEX_NAME, values: { eggGroups: sorted(pkRow.eggGroups) } } } : {}),
      });
    }

    if (zat) {
      // Fields the datamine fills outside the resolver, so the group's `granularity` still names them.
      for (const field of ['forme.evYield', 'species.eggGroups', 'species.catchRate', 'species.baseFriendship', 'move.critRatio', 'move.drain', 'move.heal', 'move.recoil']) granularity.note(field, group.id);
    }

    if (UNKNOWN_TYPE.generations.includes(group.generation)) {
      const held = withData.get(group.generation as Parameters<Generations['get']>[0]).types.get(UNKNOWN_TYPE.name);
      if (!held) throw new Error(`@pkmn/data has no ${UNKNOWN_TYPE.name} type in generation ${group.generation}`);
      const attacking = Object.values(input.types)
        .filter(t => t.id !== UNKNOWN_TYPE.id && t.introducedIn <= group.generation && base.type(t.id))
        .map(t => t.id);
      const chart = devices.damageTaken(UNKNOWN_TYPE.id, group.generation, (held as unknown as { damageTaken: Record<string, number> }).damageTaken, attacking);
      const fields = Object.fromEntries(Object.entries(chart).map(([attacker, code]) => [`damageTaken.${attacker}`, MULTIPLIER[code]]));
      apply({ kind: 'type', id: UNKNOWN_TYPE.id, group, base: fields });
    }

    const attackers = Object.values(input.types).filter(t => t.id !== UNKNOWN_TYPE.id && t.introducedIn <= group.generation && base.type(t.id));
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

  for (const { place, layers, out } of swaps) {
    if (!overrideValues.has(place)) continue;
    out[layers.fieldPath] = resolveValue<unknown>({ ...layers, override: { value: overrideValues.get(place) } }, granularity).value;
  }

  for (const { place, out, source, value, against } of tableChecks) {
    const held = out[place.fieldPath];
    if (!isDeepStrictEqual(held, value)) comparisons.push({ ...place, a: { source, value }, b: { source: against, value: held } });
  }

  return { values, comparisons, granularity };
}
