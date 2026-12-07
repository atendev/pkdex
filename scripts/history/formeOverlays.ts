import { isDeepStrictEqual } from 'node:util';
import { isMissing } from '../../src/missing.ts';
import { pastEfforts } from './pokeapiRows.ts';
import type { Forme, Species } from '../schema/species.ts';
import { loadBase, type Base } from './base.ts';
import { hasOverlayPlace, type Roster } from './entityGate.ts';
import { marker } from './markers.ts';
import { PKMN_MODS } from './mods.ts';

type State = 'present' | 'absent' | 'not-in-sources';
export interface FormeGroup {
  generation: number;
  mechanics: Readonly<Record<'abilities' | 'hiddenAbilities' | 'breeding' | 'effortYield', State>>;
}
export type FormeRosters = Readonly<Record<string, { formes?: Roster }>>;
type Resolved = Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>> | undefined;

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
const EFFORT_STATS: Readonly<Record<string, (typeof STATS)[number]>> = { hp: 'hp', attack: 'atk', defense: 'def', 'special-attack': 'spa', 'special-defense': 'spd', speed: 'spe' };

/** Base stats a side game is known to change and no source supplies (spec 2.1 rule 5). Mega Medicham takes what the sources give. */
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

export interface FormeHistoryInput {
  formes: Readonly<Record<string, Forme>>;
  species: Readonly<Record<string, Species>>;
  /** In `version-groups.json` order. */
  groups: Readonly<Record<string, FormeGroup>>;
  /** A group with no `formes` roster reads every forme as present. */
  rosters: FormeRosters;
  forme: Resolved;
  speciesValues: Resolved;
  pokemon: readonly { name: string; pokemonstats: readonly { effort: number; stat: { name: string } }[] }[];
  statPast: Parameters<typeof pastEfforts>[0];
}

/**
 * Writes forme and species `history`: per version group where the entity is present, the fields that differ from the snapshot.
 * The group's mechanics row decides each marker, so a `@pkmn` value for a mechanic the game lacks is never written (spec 4.2, 5).
 */
export function buildFormeHistory({ formes, species, groups, rosters, forme: resolved, speciesValues, pokemon, statPast }: FormeHistoryInput) {
  const effortsAt = pastEfforts(statPast);
  const current = new Map(pokemon.map(p => [p.name, p.pokemonstats]));
  const outFormes: Record<string, Forme> = {};
  for (const [id, record] of Object.entries(formes)) {
    const showdown = record.sourceIds.showdown;
    const name = record.sourceIds.pokeapi ?? '';
    const sv = groups['scarlet-violet'];
    const snapshot: Forme = showdown && sv && sv.mechanics.hiddenAbilities === 'present' && unreleasedHidden(showdown, sv.generation, 'scarlet-violet')
      ? { ...record, hiddenAbilityUnreleased: true } : record;
    const history: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation, mechanics }] of Object.entries(groups)) {
      if (!hasOverlayPlace(record, generation, rosters[group]?.formes)) continue;
      const values = resolved?.[id]?.[group];
      const flagged = showdown ? unreleasedHidden(showdown, generation, group) : false;
      const overlay: Record<string, unknown> = {};
      const put = (field: keyof Forme, value: unknown) => {
        if (!isDeepStrictEqual(value, snapshot[field])) overlay[field] = value;
      };

      if (values?.types) put('types', values.types);

      const stats: Record<string, unknown> = { ...record.baseStats };
      for (const stat of STATS) if (values?.[`baseStats.${stat}`] !== undefined) stats[stat] = values[`baseStats.${stat}`];
      if (UNSOURCED_ATK.has(`${id}:${group}`)) stats.atk = marker('no-source');
      put('baseStats', stats);

      if (mechanics.abilities !== 'present') {
        overlay.abilities = marker(mechanics.abilities === 'absent' ? 'did-not-exist' : 'no-source');
      } else {
        const abilities: Record<string, unknown> = { ...record.abilities };
        if (showdown && values && 'abilities.0' in values) {
          const { entry, mod } = pkmnSpecies(showdown, generation, group);
          const special = (mod?.abilities ?? entry?.abilities)?.S;
          for (const slot of ['0', '1', 'H', 'S']) delete abilities[slot];
          for (const slot of ['0', '1', 'H']) if (values[`abilities.${slot}`]) abilities[slot] = values[`abilities.${slot}`];
          if (special && record.abilities.S) abilities.S = record.abilities.S;
        }
        if (mechanics.hiddenAbilities !== 'present') {
          delete abilities.H;
          if (record.abilities.H) abilities.H = marker(mechanics.hiddenAbilities === 'absent' ? 'did-not-exist' : 'no-source');
        }
        put('abilities', abilities);
      }

      if (mechanics.hiddenAbilities !== 'present') {
        overlay.hiddenAbilityUnreleased = marker(mechanics.hiddenAbilities === 'absent' ? 'did-not-exist' : 'no-source');
      } else if (flagged) put('hiddenAbilityUnreleased', true);
      else if (snapshot.hiddenAbilityUnreleased !== undefined) overlay.hiddenAbilityUnreleased = marker('none-in-this-game');

      if (mechanics.effortYield !== 'present') put('evYield', marker(mechanics.effortYield === 'absent' ? 'did-not-exist' : 'no-source'));
      else {
        const efforts = Object.entries(effortsAt(name, current.get(name) ?? [], generation))
          .flatMap(([stat, effort]) => (effort > 0 && EFFORT_STATS[stat] ? [[EFFORT_STATS[stat], effort] as const] : []));
        const yields = Object.fromEntries(STATS.flatMap(stat => efforts.filter(([key]) => key === stat)));
        if (efforts.length) put('evYield', yields);
        else if (snapshot.evYield !== undefined && !isMissing(snapshot.evYield)) overlay.evYield = marker('none-in-this-game');
      }

      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    outFormes[id] = Object.keys(history).length === 0 ? snapshot : { ...snapshot, history } as Forme;
  }

  const outSpecies: Record<string, Species> = {};
  const formeIds = new Map<string, string[]>();
  for (const f of Object.values(formes)) formeIds.set(f.species, [...(formeIds.get(f.species) ?? []), f.id]);
  for (const [id, record] of Object.entries(species)) {
    const history: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation, mechanics }] of Object.entries(groups)) {
      const roster = rosters[group]?.formes;
      if (record.introducedIn > generation) continue;
      if (roster && !(formeIds.get(id) ?? []).some(f => hasOverlayPlace(formes[f]!, generation, roster))) continue;
      if (mechanics.breeding !== 'present') {
        history[group] = { eggGroups: marker(mechanics.breeding === 'absent' ? 'did-not-exist' : 'no-source') };
        continue;
      }
      const eggGroups = speciesValues?.[id]?.[group]?.eggGroups as string[] | undefined;
      if (eggGroups && !isDeepStrictEqual([...eggGroups].sort(), [...record.eggGroups].sort())) history[group] = { eggGroups };
    }
    outSpecies[id] = Object.keys(history).length === 0 ? record : { ...record, history } as Species;
  }
  return { formes: outFormes, species: outSpecies };
}
