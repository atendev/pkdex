import { isDeepStrictEqual } from 'node:util';
import { isMissing } from '../../src/missing.ts';
import { pastEfforts } from './pokeapiRows.ts';
import type { Forme, Species } from '../schema/species.ts';
import { loadBase, type Base } from './base.ts';
import { hasOverlayPlace, type Roster } from './entityGate.ts';
import { marker } from './markers.ts';
import { PKMN_MODS } from './mods.ts';
import { ZA_GROUPS } from './zaMod.ts';
import { abilitySlots as pkhexSlots, type Pkhex, type PkhexForme } from './pkhex.ts';
import { abilitySlots as xdSlots, XD_GROUP, type XdCode } from './xdCode.ts';
import type { Pret } from './pret.ts';
import type { Almars } from './almars.ts';
import type { ZaTextport } from './zaTextport.ts';
import type { ExceptionSet } from '../pipeline/exceptions.ts';

type State = 'present' | 'absent' | 'not-in-sources';
export interface FormeGroup {
  generation: number;
  mechanics: Readonly<Record<'abilities' | 'hiddenAbilities' | 'breeding' | 'effortYield', State>>;
}
export type FormeRosters = Readonly<Record<string, { formes?: Roster }>>;
type Resolved = Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>> | undefined;

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
const EFFORT_STATS: Readonly<Record<string, (typeof STATS)[number]>> = { hp: 'hp', attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe' };

/** Base stats a side game is known to change and no source supplies (spec 2.1 rule 5). The datamine's row replaces the marker where it has one. */
const UNSOURCED_ATK: ReadonlySet<string> = new Set(['meditite', 'medicham'].flatMap(id => [`${id}:legends-za`, `${id}:mega-dimension`]));

interface PkmnSpecies { unreleasedHidden?: unknown; abilities?: Readonly<Record<string, string | undefined>> }

const bases = new Map<number, Base>();
const baseOf = (generation: number) => bases.get(generation) ?? bases.set(generation, loadBase(generation)).get(generation)!;

/** The group's `@pkmn` species entry: the generation's value, then the group's mod. */
function pkmnSpecies(showdown: string, generation: number, versionGroup: string) {
  const entry = baseOf(generation).species(showdown) as PkmnSpecies | undefined;
  const data = PKMN_MODS[versionGroup]?.data;
  const mod = (data?.Species ?? data?.Pokedex)?.[showdown] as PkmnSpecies | undefined;
  return { entry, mod };
}

/** `unreleasedHidden` of the group's resolved `@pkmn` entry. A value other than `true`, `false` or absent fails the build (spec 2.1 rule 6). */
export function unreleasedHidden(showdown: string, generation: number, versionGroup: string): boolean {
  const { entry, mod } = pkmnSpecies(showdown, generation, versionGroup);
  const flag = mod && 'unreleasedHidden' in mod ? mod.unreleasedHidden : entry?.unreleasedHidden;
  if (flag !== undefined && typeof flag !== 'boolean') throw new Error(`${showdown} in ${versionGroup}: unreleasedHidden is ${JSON.stringify(flag)}, so a human must decide what it means`);
  return flag === true;
}

/** The key of `exceptions/unreleased-hidden.json`: one forme in one group, where a cited source says no game of the group released the hidden slot. */
export const unreleasedHiddenKey = (formeId: string, versionGroup: string) => `forme:${formeId}:hiddenAbilityUnreleased:${versionGroup}`;

/** The `@pkmn` flag or an `exceptions/unreleased-hidden.json` entry. A listed key is marked used. */
export function hiddenIsUnreleased(formeId: string, showdown: string | undefined, generation: number, versionGroup: string, listed?: Pick<ExceptionSet, 'allows'>): boolean {
  const curated = listed?.allows(unreleasedHiddenKey(formeId, versionGroup)) ?? false;
  return (showdown ? unreleasedHidden(showdown, generation, versionGroup) : false) || curated;
}

export interface FormeHistoryInput {
  formes: Readonly<Record<string, Forme>>;
  species: Readonly<Record<string, Species>>;
  /** In `version-groups.json` order. */
  groups: Readonly<Record<string, FormeGroup>>;
  /** A group with no `formes` roster reads every forme as present. */
  rosters: FormeRosters;
  forme: Resolved;
  speciesValues: Resolved;
  pokemon: readonly { name: string; pokemonstats: readonly { base_stat: number; effort: number; stat: { name: string } }[] }[];
  statPast: Parameters<typeof pastEfforts>[0];
  /** The Legends: Z-A datamine, for the Z-A and Mega Dimension groups. */
  zat?: ZaTextport;
  /** The PKHeX personal tables. Where a group has one, its rows win over the other sources (ADR 0005). */
  pkhex?: Pkhex;
  /** The XD tables. XD's group takes their rows over the other sources (ADR 0005). */
  xd?: XdCode;
  /** The pret tables. Generation 2's base friendship is the engine's constant, which the PKHeX tables lack. */
  pret?: Pret;
  /** Almar's lists of Colosseum. They give the game's own base experience, base friendship and catch rate, which no other source has. */
  almars?: Almars;
  /** `exceptions/unreleased-hidden.json`: groups where a cited source says the hidden slot was never handed out, though `@pkmn` sets no flag. */
  unreleasedHidden?: Pick<ExceptionSet, 'allows'>;
}

/** The snapshot's group: its values are Scarlet and Violet's final patch. */
const SNAPSHOT_GROUP = 'scarlet-violet';

const SPECIES_TABLE_FIELDS = ['catchRate', 'baseFriendship', 'growthRate', 'hatchCycles', 'genderRatio'] as const;
const FORME_TABLE_FIELDS = ['baseExperience', 'height', 'weight'] as const;

/** Groups with no PKHeX table of their own whose catch rates and base experience are another group's. */
const BORROWED_TABLE_GROUP: Readonly<Record<string, string>> = { 'red-green-japan': 'red-blue', 'blue-japan': 'red-blue' };

/** The snapshot with the Scarlet and Violet table's values where it has them. The table is the game's own data, so it stands for the snapshot's group. */
function withTableForme(record: Forme, row: PkhexForme | undefined): Forme {
  if (!row) return record;
  const out: Record<string, unknown> = { ...record };
  for (const field of FORME_TABLE_FIELDS) if (row[field] !== undefined) out[field] = row[field];
  if (row.evYield && Object.keys(row.evYield).length) out.evYield = row.evYield;
  return out as unknown as Forme;
}

function withTableSpecies(record: Species, row: PkhexForme | undefined): Species {
  if (!row) return record;
  const out: Record<string, unknown> = { ...record };
  for (const field of SPECIES_TABLE_FIELDS) if (row[field] !== undefined) out[field] = row[field];
  return out as unknown as Species;
}

/**
 * Writes forme and species `history`: per version group where the entity is present, the fields that differ from the snapshot.
 * The group's mechanics row decides each marker, so a `@pkmn` value for a mechanic the game lacks is never written (spec 4.2, 5).
 */
export function buildFormeHistory({ formes, species, groups, rosters, forme: resolved, speciesValues, pokemon, statPast, zat, pkhex, xd, pret, almars, unreleasedHidden: listed }: FormeHistoryInput) {
  const effortsAt = pastEfforts(statPast);
  const current = new Map(pokemon.map(p => [p.name, p.pokemonstats]));
  const outFormes: Record<string, Forme> = {};
  for (const [id, record] of Object.entries(formes)) {
    const showdown = record.sourceIds.showdown;
    const name = record.sourceIds.pokeapi ?? '';
    const sv = groups['scarlet-violet'];
    const zatForme = zat?.forme(id);
    const tabled = withTableForme(record, pkhex && hasOverlayPlace(record, sv?.generation ?? 9, rosters[SNAPSHOT_GROUP]?.formes) ? pkhex.forme(id, SNAPSHOT_GROUP) : undefined);
    // A Mega only Z-A has takes its effort yield from the dump, which is its current value. PokeAPI has none.
    const withYield: Forme = zatForme?.newMega && isMissing(tabled.evYield) && Object.keys(zatForme.evYield).length ? { ...tabled, evYield: zatForme.evYield } : tabled;
    const snapshot: Forme = showdown && sv && sv.mechanics.hiddenAbilities === 'present' && unreleasedHidden(showdown, sv.generation, 'scarlet-violet')
      ? { ...withYield, hiddenAbilityUnreleased: true } : withYield;
    const history: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation, mechanics }] of Object.entries(groups)) {
      if (!hasOverlayPlace(record, generation, rosters[group]?.formes)) continue;
      const values = resolved?.[id]?.[group];
      const zaGroup = (ZA_GROUPS as readonly string[]).includes(group);
      const flagged = hiddenIsUnreleased(id, showdown, generation, group, listed);
      const pkRow = pkhex?.forme(id, group);
      const xdRow = group === XD_GROUP ? xd?.forme(id) : undefined;
      const tableSlots = pkRow && pkhex ? pkhexSlots(pkRow, pkhex.abilities) : xdRow && xd ? { ...xdSlots(xdRow, xd.abilities), H: undefined } : undefined;
      const overlay: Record<string, unknown> = {};
      const put = (field: keyof Forme, value: unknown) => {
        if (!isDeepStrictEqual(value, snapshot[field])) overlay[field] = value;
      };

      if (pkRow?.types) put('types', pkRow.types);
      else if (xdRow) put('types', xdRow.types);
      else if (values?.types) put('types', values.types);

      const stats: Record<string, unknown> = { ...record.baseStats };
      for (const stat of STATS) if (values?.[`baseStats.${stat}`] !== undefined) stats[stat] = values[`baseStats.${stat}`];
      if (pkRow?.baseStats) Object.assign(stats, pkRow.baseStats);
      if (xdRow) Object.assign(stats, xdRow.baseStats);
      if (UNSOURCED_ATK.has(`${id}:${group}`) && !(zaGroup && zatForme)) stats.atk = marker('no-source');
      put('baseStats', stats);

      // A game whose mechanic no allowed source settles still has the table's slots, and they stand (ADR 0005).
      const fromTable = tableSlots !== undefined && mechanics.abilities !== 'absent';
      if (mechanics.abilities !== 'present' && !fromTable) {
        overlay.abilities = marker(mechanics.abilities === 'absent' ? 'did-not-exist' : 'no-source');
      } else {
        const abilities: Record<string, unknown> = { ...record.abilities };
        if (fromTable) {
          const { entry, mod } = showdown ? pkmnSpecies(showdown, generation, group) : { entry: undefined, mod: undefined };
          const special = (mod?.abilities ?? entry?.abilities)?.S;
          for (const slot of ['0', '1', 'H', 'S']) delete abilities[slot];
          for (const slot of ['0', '1', 'H'] as const) if (tableSlots[slot]) abilities[slot] = tableSlots[slot];
          if (special && record.abilities.S) abilities.S = record.abilities.S;
        } else if (showdown && values && 'abilities.0' in values) {
          const { entry, mod } = pkmnSpecies(showdown, generation, group);
          const special = (mod?.abilities ?? entry?.abilities)?.S;
          for (const slot of ['0', '1', 'H', 'S']) delete abilities[slot];
          for (const slot of ['0', '1', 'H']) if (values[`abilities.${slot}`]) abilities[slot] = values[`abilities.${slot}`];
          if (special && record.abilities.S) abilities.S = record.abilities.S;
        }
        if (mechanics.hiddenAbilities !== 'present' && !(fromTable && mechanics.hiddenAbilities === 'not-in-sources')) {
          delete abilities.H;
          if (record.abilities.H) abilities.H = marker(mechanics.hiddenAbilities === 'absent' ? 'did-not-exist' : 'no-source');
        }
        put('abilities', abilities);
      }

      if (mechanics.hiddenAbilities !== 'present') {
        overlay.hiddenAbilityUnreleased = marker(mechanics.hiddenAbilities === 'absent' ? 'did-not-exist' : 'no-source');
      } else if (zaGroup && zat) {
        // The dump says whether a forme has a hidden slot and not whether the game hands it out, so the flag has no source.
        const view = (overlay.abilities ?? snapshot.abilities) as Record<string, unknown> | undefined;
        if (view?.H && !isMissing(view.H)) overlay.hiddenAbilityUnreleased = marker('no-source');
        else if (snapshot.hiddenAbilityUnreleased !== undefined) overlay.hiddenAbilityUnreleased = marker('none-in-this-game');
      } else if (flagged) put('hiddenAbilityUnreleased', true);
      else if (snapshot.hiddenAbilityUnreleased !== undefined) overlay.hiddenAbilityUnreleased = marker('none-in-this-game');

      if (pkRow?.evYield && Object.keys(pkRow.evYield).length) put('evYield', pkRow.evYield);
      else if (mechanics.effortYield !== 'present') put('evYield', marker(mechanics.effortYield === 'absent' ? 'did-not-exist' : 'no-source'));
      // PokeAPI's yields are not the game's own, and several differ from its table.
      else if (group === 'legends-arceus') put('evYield', marker('no-source'));
      else if (zaGroup && zatForme) put('evYield', zatForme.evYield);
      else {
        const efforts = Object.entries(effortsAt(name, current.get(name) ?? [], generation))
          .flatMap(([stat, effort]) => (effort > 0 && EFFORT_STATS[stat] ? [[EFFORT_STATS[stat], effort] as const] : []));
        const yields = Object.fromEntries(STATS.flatMap(stat => efforts.filter(([key]) => key === stat)));
        // Every Pokémon yields some EV, so none at all is a hole in PokeAPI and the snapshot stands.
        if (efforts.length) put('evYield', yields);
      }

      if (pkRow) for (const field of FORME_TABLE_FIELDS) if (pkRow[field] !== undefined) put(field, pkRow[field]);
      if (xdRow) put('baseExperience', xdRow.baseExperience);
      const borrowed = BORROWED_TABLE_GROUP[group];
      const borrowedExperience = borrowed ? pkhex?.forme(id, borrowed)?.baseExperience : undefined;
      if (borrowedExperience !== undefined) put('baseExperience', borrowedExperience);
      // Colosseum's list gives the game's own value for the species' default forme. The snapshot's is the current one, so the list fills where they differ.
      const own = group === 'colosseum' && species[record.species]?.formes?.[0] === id ? almars?.colosseumSpecies(species[record.species]!.num) : undefined;
      if (own) put('baseExperience', own.baseExp);

      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    outFormes[id] = Object.keys(history).length === 0 ? snapshot : { ...snapshot, history } as Forme;
  }

  const outSpecies: Record<string, Species> = {};
  const formeIds = new Map<string, string[]>();
  for (const f of Object.values(formes)) formeIds.set(f.species, [...(formeIds.get(f.species) ?? []), f.id]);
  for (const [id, source] of Object.entries(species)) {
    const tableAt = (group: string, generation: number) => pkhex?.speciesRow(source.formes ?? [], group, id => formes[id] !== undefined && hasOverlayPlace(formes[id]!, generation, rosters[group]?.formes));
    const record = withTableSpecies(source, tableAt(SNAPSHOT_GROUP, groups[SNAPSHOT_GROUP]?.generation ?? 9));
    const history: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation, mechanics }] of Object.entries(groups)) {
      const roster = rosters[group]?.formes;
      if (record.introducedIn > generation) continue;
      if (roster && !(formeIds.get(id) ?? []).some(f => hasOverlayPlace(formes[f]!, generation, roster))) continue;
      const pkRow = group === XD_GROUP ? undefined : tableAt(group, generation);
      const xdRow = group === XD_GROUP ? xd?.speciesRow(source.formes ?? [], id => formes[id] !== undefined && hasOverlayPlace(formes[id]!, generation, roster)) : undefined;
      const zaRow = (ZA_GROUPS as readonly string[]).includes(group) && record.formes?.[0] ? zat?.forme(record.formes[0]) : undefined;
      const row: Partial<Pick<PkhexForme, (typeof SPECIES_TABLE_FIELDS)[number]>> | undefined = pkRow ?? xdRow ?? zaRow;
      const borrowed = BORROWED_TABLE_GROUP[group];
      const catchRate = borrowed ? tableAt(borrowed, generation)?.catchRate : row?.catchRate;
      const overlay: Record<string, unknown> = {};
      for (const field of SPECIES_TABLE_FIELDS) {
        // No PKHeX table has a friendship byte for Generation 2, and the engine gives every new Pokémon the same value.
        const value = field === 'catchRate' ? catchRate : field === 'baseFriendship' && row?.baseFriendship === undefined ? pret?.baseFriendship(group) : row?.[field];
        if (value !== undefined && !isDeepStrictEqual(value, record[field])) overlay[field] = value;
      }
      const own = group === 'colosseum' ? almars?.colosseumSpecies(source.num) : undefined;
      if (own) for (const [field, value] of [['catchRate', own.catchRate], ['baseFriendship', own.baseHappiness]] as const) if (!isDeepStrictEqual(value, record[field])) overlay[field] = value;
      // The dump holds egg groups for the Z-A groups whether or not they have breeding, so its row stands for the field there. So does a PKHeX table.
      const zatEggs = zaRow?.eggGroups;
      if (mechanics.breeding !== 'present' && !zatEggs && !pkRow?.eggGroups) {
        overlay.eggGroups = marker(mechanics.breeding === 'absent' ? 'did-not-exist' : 'no-source');
      } else {
        const eggGroups = pkRow?.eggGroups ?? (speciesValues?.[id]?.[group]?.eggGroups as string[] | undefined);
        if (eggGroups && !isDeepStrictEqual([...eggGroups].sort(), [...record.eggGroups].sort())) overlay.eggGroups = pkRow?.eggGroups ? [...eggGroups].sort() : eggGroups;
      }
      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    outSpecies[id] = Object.keys(history).length === 0 ? record : { ...record, history } as Species;
  }
  return { formes: outFormes, species: outSpecies };
}
