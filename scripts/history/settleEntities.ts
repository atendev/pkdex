import { isMissing } from '../../src/missing.ts';
import { toId } from '../ids/toId.ts';
import type { Forme, Species } from '../schema/species.ts';
import type { Mechanics } from '../schema/world.ts';
import { ALMARS_NAME } from './almars.ts';
import type { HistoryInput, HistoryValues, SnapshotValues } from './compare.ts';
import type { ConflictKind } from './conflicts.ts';
import { hasOverlayPlace } from './entityGate.ts';
import { hiddenIsUnreleased, pkmnSpecies, unreleasedHidden } from './hiddenAbility.ts';
import { marker } from './markers.ts';
import { abilitySlots as pkhexSlots, PKHEX_NAME, type Pkhex, type PkhexForme } from './pkhex.ts';
import type { HistoryGroup } from './groups.ts';
import { pastEfforts } from './pokeapiRows.ts';
import { PRET_NAME } from './pret.ts';
import { UNSOURCED, type Settled, type Source } from './resolve.ts';
import { abilitySlots as xdSlots, XD_GROUP, XDCODE_NAME, type XdCode } from './xdCode.ts';
import { ZA_GROUPS } from './zaMod.ts';
import { ZA_TEXTPORT_NAME } from './zaTextport.ts';

export type Fields = Record<string, unknown>;
type SettledRecord = Record<string, Settled>;

/** Base stats a side game is known to change and no source supplies (spec 2.1 rule 5). */
const UNSOURCED_ATK: ReadonlySet<string> = new Set(['meditite', 'medicham'].flatMap(id => [`${id}:legends-za`, `${id}:mega-dimension`]));
/** Groups where PokeAPI's effort yields are known not to be the game's own. */
const UNSOURCED_EVYIELD: ReadonlySet<string> = new Set(['legends-arceus']);
/** The layers that carry `@pkmn`'s or PokeAPI's value into a group, which do not count in an unsourced place. */
const INHERITED: ReadonlySet<string> = new Set(['@pkmn', 'pokeapi']);

/** Groups with no PKHeX table of their own whose catch rates and base experience are another group's. */
const BORROWED_TABLE_GROUP: Readonly<Record<string, string>> = { 'red-green-japan': 'red-blue', 'blue-japan': 'red-blue' };

const EFFORT_STATS: Readonly<Record<string, string>> = { hp: 'hp', attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe' };

/** The fields a game takes straight from its own table's row, which no layer of the resolver notes. */
export const SPECIES_ROW_FIELDS = ['catchRate', 'baseFriendship', 'growthRate', 'hatchCycles', 'genderRatio', 'eggGroups'] as const;

/** The snapshot's group: its values are Scarlet and Violet's final patch. */
const SNAPSHOT_GROUP = 'scarlet-violet';
export const SPECIES_SNAPSHOT_FIELDS = ['catchRate', 'baseFriendship', 'growthRate', 'hatchCycles', 'genderRatio'] as const;
const FORME_SNAPSHOT_FIELDS = ['baseExperience', 'height', 'weight', 'evYield'] as const;

export const STATS = { hp: 'hp', atk: 'attack', def: 'defense', spa: 'special-attack', spd: 'special-defense', spe: 'speed' } as const;
export const SLOTS = ['0', '1', 'H'] as const;

/** Drops unset fields, so a missing value on either side is never compared. */
export const defined = (fields: Fields): Fields => Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));

/** A fill speaks only where nothing above it that counts gives a value. Two fills for one place fail the build. */
export function fillPlace(fields: SettledRecord, path: string, place: string, fills: readonly Settled[]): void {
  const spoke = fills.filter(fill => fill.value !== undefined);
  if (spoke.length > 1) throw new Error(`two fills for ${place} ${path}: ${spoke.map(fill => fill.source).join(' and ')}`);
  const [fill] = spoke;
  if (fill && (!fields[path] || fields[path].source === UNSOURCED)) fields[path] = fill;
}

type SettleInput = Pick<HistoryInput, 'formes' | 'species' | 'rosters' | 'mechanics' | 'unreleasedHidden' | 'zat' | 'pkhex' | 'xd' | 'almars' | 'pret'> & {
  pokeapi: Pick<HistoryInput['pokeapi'], 'pokemon' | 'statPast'>;
};
type SettleGroup = Pick<HistoryGroup, 'id' | 'generation'>;

/** The one row the group's own game holds for a forme or species: PKHeX's, else XD's in XD's group. */
type FormeTable = { fields: Fields } & (
  | { source: typeof PKHEX_NAME; row: PkhexForme }
  | { source: typeof XDCODE_NAME; row: NonNullable<ReturnType<XdCode['forme']>> });
type SpeciesTable =
  | { source: typeof PKHEX_NAME; row: NonNullable<ReturnType<Pkhex['speciesRow']>> }
  | { source: typeof XDCODE_NAME; row: NonNullable<ReturnType<XdCode['speciesRow']>> };

interface GameTables {
  /** Read it only for a forme with a place in the group. */
  forme(id: string, versionGroup: string): FormeTable | undefined;
  species(record: HistoryInput['species'][string], group: SettleGroup): SpeciesTable | undefined;
}

const memo = <T>(read: () => T, key: string, held: Map<string, T>): T => {
  if (!held.has(key)) held.set(key, read());
  return held.get(key)!;
};

/** Reads each table row once, for the settling and for the comparisons. */
export function gameTables(input: SettleInput): GameTables {
  const formes = new Map<string, FormeTable | undefined>();
  const species = new Map<string, SpeciesTable | undefined>();
  const formeFields = (row: Pick<PkhexForme, 'types' | 'baseStats' | 'baseExperience'> & Partial<Omit<PkhexForme, 'abilityNumbers'>>, slots: Partial<Record<(typeof SLOTS)[number], string>> | undefined, versionGroup: string): Fields => defined({
    types: row.types?.map(toId),
    ...statPaths(row.baseStats),
    // A game whose mechanic no allowed source settles still has the table's slots, and they stand (ADR 0005).
    ...(slots && input.mechanics[versionGroup]!.abilities !== 'absent' ? Object.fromEntries(SLOTS.map(slot => [`abilities.${slot}`, slots[slot] ? toId(slots[slot]) : null])) : {}),
    evYield: row.evYield && Object.keys(row.evYield).length ? row.evYield : undefined,
    baseExperience: row.baseExperience,
    height: row.height,
    weight: row.weight,
  });
  const readForme = (id: string, versionGroup: string): FormeTable | undefined => {
    const pkRow = input.pkhex?.forme(id, versionGroup);
    if (pkRow) return { source: PKHEX_NAME, row: pkRow, fields: formeFields(pkRow, pkhexSlots(pkRow, input.pkhex!.abilities), versionGroup) };
    const xdRow = versionGroup === XD_GROUP ? input.xd?.forme(id) : undefined;
    if (xdRow) return { source: XDCODE_NAME, row: xdRow, fields: formeFields(xdRow, { ...xdSlots(xdRow, input.xd!.abilities), H: undefined }, versionGroup) };
    return undefined;
  };
  const readSpecies = (formeIds: readonly string[], group: SettleGroup): SpeciesTable | undefined => {
    const placed = (id: string) => input.formes[id] !== undefined && hasOverlayPlace(input.formes[id], group.generation, input.rosters?.[group.id]?.formes);
    if (group.id === XD_GROUP) {
      const row = input.xd?.speciesRow(formeIds, placed);
      return row && { source: XDCODE_NAME, row };
    }
    const row = input.pkhex?.speciesRow(formeIds, group.id, placed);
    return row && { source: PKHEX_NAME, row };
  };
  return {
    forme: (id, versionGroup) => memo(() => readForme(id, versionGroup), `${id}:${versionGroup}`, formes),
    species: (record, group) => memo(() => readSpecies(record.formes ?? [], group), `${record.id}:${group.id}`, species),
  };
}

/**
 * Lays each entity's own tables over the layered `values`, then the fills, the unsourced markers and the mechanics markers.
 * Returns the values that replace the snapshot's own.
 */
export function settleOwn(input: SettleInput, groups: readonly SettleGroup[], values: HistoryValues, tables: GameTables = gameTables(input)): SnapshotValues {
  settleFormes(input, groups, values, tables);
  settleSpecies(input, groups, values, tables);
  const snapshot = snapshotValues(input, groups, values);
  markFormes(input, groups, values, snapshot);
  markSpecies(input, groups, values);
  return snapshot;
}

const fieldsAt = (values: HistoryValues, kind: ConflictKind, id: string, versionGroup: string): SettledRecord =>
  values[kind]?.[id]?.[versionGroup] ?? {};

/** Stores an entity's settled fields. One no source spoke of gets no entry. */
const keep = (values: HistoryValues, kind: ConflictKind, id: string, versionGroup: string, fields: SettledRecord): void => {
  if (Object.keys(fields).length) ((values[kind] ??= {})[id] ??= {})[versionGroup] = fields;
};

const set = (fields: SettledRecord, source: Source, entries: Fields): void => {
  for (const [path, value] of Object.entries(entries)) if (value !== undefined) fields[path] = { value, source };
};

const statPaths = (stats: Partial<Record<string, number>> | undefined): Fields =>
  Object.fromEntries(Object.keys(STATS).map(key => [`baseStats.${key}`, stats?.[key]]));

const isZa = (group: SettleGroup) => (ZA_GROUPS as readonly string[]).includes(group.id);

function settleFormes(input: SettleInput, groups: readonly SettleGroup[], values: HistoryValues, tables: GameTables): void {
  const efforts = pastEfforts(input.pokeapi.statPast);
  const currentEfforts = new Map(input.pokeapi.pokemon.map(p => [p.name, p.pokemonstats.map(s => ({ base_stat: s.base_stat, effort: s.effort ?? 0, stat: s.stat }))]));
  for (const group of groups) {
    for (const record of Object.values(input.formes)) {
      if (!hasOverlayPlace(record, group.generation, input.rosters?.[group.id]?.formes)) continue;
      const { id } = record;
      const fields = fieldsAt(values, 'forme', id, group.id);
      const showdown = record.sourceIds.showdown;
      const name = record.sourceIds.pokeapi ?? '';
      const zatForme = isZa(group) ? input.zat?.forme(id) : undefined;
      if (zatForme) set(fields, ZA_TEXTPORT_NAME, { types: zatForme.types.map(toId), ...statPaths(zatForme.baseStats) });

      const table = tables.forme(id, group.id);
      if (table) set(fields, table.source, table.fields);
      if (zatForme) set(fields, PKHEX_NAME, { baseExperience: input.pkhex?.zaBaseExperience(zatForme.national, zatForme.form) });
      const first = record.species === undefined ? undefined : input.species[record.species]?.formes?.[0];
      const shared = first === undefined ? undefined : input.zat?.forme(first)?.baseFriendship;
      if (zatForme && shared !== undefined && zatForme.baseFriendship !== shared) set(fields, ZA_TEXTPORT_NAME, { baseFriendship: zatForme.baseFriendship });

      if (!fields.evYield) {
        if (zatForme) set(fields, ZA_TEXTPORT_NAME, { evYield: zatForme.evYield });
        else if (UNSOURCED_EVYIELD.has(group.id)) set(fields, UNSOURCED, { evYield: marker('no-source') });
        else {
          const held = Object.entries(efforts(name, currentEfforts.get(name) ?? [], group.generation))
            .flatMap(([stat, effort]) => (effort > 0 && EFFORT_STATS[stat] ? [[EFFORT_STATS[stat], effort] as const] : []));
          // Every Pokémon yields some EV, so none at all is a hole in PokeAPI and the snapshot stands.
          if (held.length) set(fields, 'pokeapi', { evYield: Object.fromEntries(Object.keys(STATS).flatMap(stat => held.filter(([key]) => key === stat))) });
        }
      }

      const borrowed = BORROWED_TABLE_GROUP[group.id];
      const species = record.species === undefined ? undefined : input.species[record.species];
      // Colosseum's list gives the game's own value for the species' default forme.
      const almar = group.id === 'colosseum' && species?.formes?.[0] === id && typeof species.num === 'number' ? input.almars?.colosseumSpecies(species.num) : undefined;
      fillPlace(fields, 'baseExperience', `forme ${id} in ${group.id}`, [
        { source: PKHEX_NAME, own: false, value: borrowed ? input.pkhex?.forme(id, borrowed)?.baseExperience : undefined },
        { source: ALMARS_NAME, value: almar?.baseExp },
      ]);

      const atk = fields['baseStats.atk'];
      if (UNSOURCED_ATK.has(`${id}:${group.id}`) && (!atk || INHERITED.has(atk.source))) set(fields, UNSOURCED, { 'baseStats.atk': marker('no-source') });

      // `@pkmn`'s special ability slot, which no table or PokeAPI row holds, so it is not compared.
      if (showdown && fields['abilities.0']) {
        const { entry, mod } = pkmnSpecies(showdown, group.generation, group.id);
        const held = mod?.abilities ?? entry?.abilities;
        fields['abilities.S'] = { value: (held?.S && record.abilities?.S) || null, source: '@pkmn' };
      }
      keep(values, 'forme', id, group.id, fields);
    }
  }

  // A Mega only Z-A has takes its current values from Z-A's own data: the effort yield from the dump, the base experience from
  // `personal_za`. PokeAPI has neither.
  for (const record of Object.values(input.formes)) {
    const zatForme = input.zat?.forme(record.id);
    if (!zatForme) continue;
    const fields = fieldsAt(values, 'forme', record.id, SNAPSHOT_GROUP);
    if (zatForme.newMega && isMissing(record.evYield) && Object.keys(zatForme.evYield).length && fields.evYield?.source !== PKHEX_NAME) set(fields, ZA_TEXTPORT_NAME, { evYield: zatForme.evYield });
    if (isMissing(record.baseExperience) && !fields.baseExperience) set(fields, PKHEX_NAME, { baseExperience: input.pkhex?.zaBaseExperience(zatForme.national, zatForme.form) });
    keep(values, 'forme', record.id, SNAPSHOT_GROUP, fields);
  }
}

function settleSpecies(input: SettleInput, groups: readonly SettleGroup[], values: HistoryValues, tables: GameTables): void {
  for (const group of groups) {
    const placed = (id: string) => input.formes[id] !== undefined && hasOverlayPlace(input.formes[id], group.generation, input.rosters?.[group.id]?.formes);
    const tableAt = (formeIds: readonly string[], versionGroup: string) => input.pkhex?.speciesRow(formeIds, versionGroup, placed);
    for (const record of Object.values(input.species)) {
      const { id } = record;
      const formeIds = record.formes ?? [];
      const fields = fieldsAt(values, 'species', id, group.id);
      const zaRow = isZa(group) && formeIds[0] ? input.zat?.forme(formeIds[0]) : undefined;
      const table = tables.species(record, group);
      const row = table?.row;
      for (const field of SPECIES_ROW_FIELDS) {
        if (field === 'eggGroups') continue;
        if (zaRow && field in zaRow) set(fields, ZA_TEXTPORT_NAME, { [field]: zaRow[field as keyof typeof zaRow] });
        if (row && field in row) set(fields, table.source, { [field]: row[field as keyof typeof row] });
      }
      // The layers skip a species with no `@pkmn` entry, so the datamine's egg groups are laid here.
      if (zaRow?.eggGroups && !fields.eggGroups) set(fields, ZA_TEXTPORT_NAME, { eggGroups: zaRow.eggGroups.map(toId).sort() });
      if (table?.source === PKHEX_NAME && table.row.eggGroups) set(fields, PKHEX_NAME, { eggGroups: table.row.eggGroups.map(toId).sort() });

      const borrowed = BORROWED_TABLE_GROUP[group.id];
      const almar = group.id === 'colosseum' && typeof record.num === 'number' ? input.almars?.colosseumSpecies(record.num) : undefined;
      const place = `species ${id} in ${group.id}`;
      fillPlace(fields, 'catchRate', place, [
        { source: PKHEX_NAME, own: false, value: borrowed ? tableAt(formeIds, borrowed)?.catchRate : undefined },
        { source: ALMARS_NAME, value: almar?.catchRate },
      ]);
      // No PKHeX table has a friendship byte for Generation 2, and the engine gives every new Pokémon the same value.
      fillPlace(fields, 'baseFriendship', place, [
        { source: PRET_NAME, value: input.pret?.baseFriendship(group.id) },
        { source: ALMARS_NAME, value: almar?.baseHappiness },
      ]);
      keep(values, 'species', id, group.id, fields);
    }
  }
}

const fromGameTable = (source: Source | undefined) => source === PKHEX_NAME || source === XDCODE_NAME;

/** The snapshot group's table is the game's own data, so it stands for the snapshot, as does the yield only a Z-A datamine row gives it. */
function snapshotValues(input: SettleInput, groups: readonly SettleGroup[], values: HistoryValues): SnapshotValues {
  const tabled = (settled: SettledRecord, fields: readonly string[]): Fields =>
    Object.fromEntries(fields.flatMap(field => (fromGameTable(settled[field]?.source) ? [[field, settled[field]!.value] as const] : [])));
  const sv = groups.find(g => g.id === SNAPSHOT_GROUP);
  const out: SnapshotValues = { forme: {}, species: {} };
  for (const record of Object.values(input.formes)) {
    const own = fieldsAt(values, 'forme', record.id, SNAPSHOT_GROUP);
    const held = tabled(own, FORME_SNAPSHOT_FIELDS);
    if (own.evYield?.source === ZA_TEXTPORT_NAME && isMissing(record.evYield)) held.evYield = own.evYield.value;
    const showdown = record.sourceIds.showdown;
    if (showdown && sv && input.mechanics[sv.id]!.hiddenAbilities === 'present' && unreleasedHidden(showdown, sv.generation, sv.id)) held.hiddenAbilityUnreleased = true;
    if (Object.keys(held).length) out.forme[record.id] = held as Partial<Forme>;
  }
  for (const id of Object.keys(input.species)) {
    const held = tabled(fieldsAt(values, 'species', id, SNAPSHOT_GROUP), SPECIES_SNAPSHOT_FIELDS);
    if (Object.keys(held).length) out.species[id] = held as Partial<Species>;
  }
  return out;
}

const mechanicMarker = (state: Mechanics['abilities']): Settled =>
  state === 'absent' ? { value: marker('did-not-exist'), source: 'mechanics' } : { value: marker('no-source'), source: UNSOURCED };

/**
 * Settles `abilities`, `hiddenAbilityUnreleased` and `evYield` as each group ships them, from the slots and the group's mechanics,
 * so a `@pkmn` value for a mechanic the game lacks is never written (spec 4.2, 5). An `undefined` value is one the group does not have.
 */
function markFormes(input: SettleInput, groups: readonly SettleGroup[], values: HistoryValues, snapshot: SnapshotValues): void {
  for (const group of groups) {
    const mechanics = input.mechanics[group.id]!;
    for (const record of Object.values(input.formes)) {
      if (!hasOverlayPlace(record, group.generation, input.rosters?.[group.id]?.formes)) continue;
      const { id } = record;
      const fields = fieldsAt(values, 'forme', id, group.id);
      const own = record.abilities as Readonly<Record<string, unknown>> | undefined;
      // Read for every group, so a flag that is not a boolean fails in one without hidden abilities too.
      const flagged = hiddenIsUnreleased(id, record.sourceIds.showdown, group.generation, group.id, input.unreleasedHidden);

      const fromTable = fromGameTable(fields['abilities.0']?.source);
      // Z-A's stored values come from the game's own dump, so every forme it holds keeps its slots.
      const held = (state: Mechanics['abilities']) => state === 'present' || (state === 'stored' && (fromTable || isZa(group)));
      if (!held(mechanics.abilities) && !fromTable) fields.abilities = mechanicMarker(mechanics.abilities);
      else {
        const abilities: Fields = { ...own };
        if (fields['abilities.0']) {
          for (const slot of ['0', '1', 'H', 'S']) delete abilities[slot];
          for (const slot of ['0', '1', 'H', 'S']) if (fields[`abilities.${slot}`]?.value) abilities[slot] = fields[`abilities.${slot}`]!.value;
        }
        if (!held(mechanics.hiddenAbilities) && !(fromTable && mechanics.hiddenAbilities === 'not-in-sources')) {
          delete abilities.H;
          if (own?.H) abilities.H = mechanicMarker(mechanics.hiddenAbilities).value;
        }
        fields.abilities = { value: abilities, source: fields['abilities.0']?.source ?? 'pokeapi' };
      }

      const hasHidden = held(mechanics.hiddenAbilities);
      if (hasHidden && isZa(group)) {
        // The dump says whether a forme has a hidden slot and not whether the game hands it out, so the flag has no source.
        const view = fields.abilities.value as Fields;
        fields.hiddenAbilityUnreleased = view.H && !isMissing(view.H) ? mechanicMarker('not-in-sources') : { value: undefined, source: ZA_TEXTPORT_NAME, own: false };
      } else if (mechanics.hiddenAbilities !== 'present') fields.hiddenAbilityUnreleased = mechanicMarker(mechanics.hiddenAbilities);
      else fields.hiddenAbilityUnreleased = { value: flagged || undefined, source: '@pkmn' };

      if (!fromGameTable(fields.evYield?.source) && mechanics.effortYield !== 'present') fields.evYield = mechanicMarker(mechanics.effortYield);
      keep(values, 'forme', id, group.id, fields);
    }
  }
}

/** Settles the egg groups' marker. The Z-A dump holds them whether or not its groups have breeding, so its row stands there, as a PKHeX table's does. */
function markSpecies(input: SettleInput, groups: readonly SettleGroup[], values: HistoryValues): void {
  for (const group of groups) {
    const { breeding } = input.mechanics[group.id]!;
    if (breeding === 'present') continue;
    for (const id of Object.keys(input.species)) {
      const fields = fieldsAt(values, 'species', id, group.id);
      const source = fields.eggGroups?.source;
      if (source === PKHEX_NAME || source === ZA_TEXTPORT_NAME) continue;
      fields.eggGroups = mechanicMarker(breeding);
      keep(values, 'species', id, group.id, fields);
    }
  }
}
