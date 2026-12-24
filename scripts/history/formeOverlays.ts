import { isDeepStrictEqual } from 'node:util';
import { isMissing } from '../../src/missing.ts';
import type { Forme, Species } from '../schema/species.ts';
import { loadBase, type Base } from './base.ts';
import { hasOverlayPlace, hasSpeciesPlace, type Rosters } from './entityGate.ts';
import { marker } from './markers.ts';
import { PKMN_MODS } from './mods.ts';
import { ZA_GROUPS } from './zaMod.ts';
import { PKHEX_NAME } from './pkhex.ts';
import type { SettledFields } from './resolve.ts';
import { XDCODE_NAME } from './xdCode.ts';
import { ZA_TEXTPORT_NAME } from './zaTextport.ts';
import type { ExceptionSet } from '../pipeline/exceptions.ts';

type State = 'present' | 'absent' | 'not-in-sources';
export interface FormeGroup {
  generation: number;
  mechanics: Readonly<Record<'abilities' | 'hiddenAbilities' | 'breeding' | 'effortYield', State>>;
}
type Resolved = Readonly<Record<string, Readonly<Record<string, SettledFields>>>> | undefined;

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;

interface PkmnSpecies { unreleasedHidden?: unknown }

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
  rosters: Rosters;
  /** `resolveHistory(...).values`: by entity, then group. */
  settled: { forme?: Resolved; species?: Resolved };
  /** `exceptions/unreleased-hidden.json`: groups where a cited source says the hidden slot was never handed out, though `@pkmn` sets no flag. */
  unreleasedHidden?: Pick<ExceptionSet, 'allows'>;
}

/** The snapshot's group: its values are Scarlet and Violet's final patch. */
const SNAPSHOT_GROUP = 'scarlet-violet';

const SPECIES_TABLE_FIELDS = ['catchRate', 'baseFriendship', 'growthRate', 'hatchCycles', 'genderRatio'] as const;
const FORME_TABLE_FIELDS = ['baseExperience', 'height', 'weight'] as const;

const fromGameTable = (source: string | undefined) => source === PKHEX_NAME || source === XDCODE_NAME;

/** The snapshot with the Scarlet and Violet table's values where it has them. The table is the game's own data, so it stands for the snapshot's group. */
function withTable<R extends object>(record: R, settled: SettledFields | undefined, fields: readonly string[]): R {
  const held = fields.flatMap(field => (fromGameTable(settled?.[field]?.source) ? [[field, settled![field]!.value] as const] : []));
  return held.length ? { ...record, ...Object.fromEntries(held) } : record;
}

/**
 * Writes forme and species `history`: per version group where the entity is present, the settled fields that differ from the snapshot.
 * The group's mechanics row decides each marker, so a `@pkmn` value for a mechanic the game lacks is never written (spec 4.2, 5).
 */
export function buildFormeHistory({ formes, species, groups, rosters, settled, unreleasedHidden: listed }: FormeHistoryInput) {
  const outFormes: Record<string, Forme> = {};
  for (const [id, record] of Object.entries(formes)) {
    const showdown = record.sourceIds.showdown;
    const sv = groups[SNAPSHOT_GROUP];
    const own = settled.forme?.[id]?.[SNAPSHOT_GROUP];
    const tabled = withTable(record, own, [...FORME_TABLE_FIELDS, 'evYield']);
    // A yield the resolver gives a snapshot that lacks one, which only a Z-A datamine row does.
    const withYield: Forme = own?.evYield?.source === ZA_TEXTPORT_NAME && isMissing(tabled.evYield) ? { ...tabled, evYield: own.evYield.value as Forme['evYield'] } : tabled;
    const snapshot: Forme = showdown && sv && sv.mechanics.hiddenAbilities === 'present' && unreleasedHidden(showdown, sv.generation, SNAPSHOT_GROUP)
      ? { ...withYield, hiddenAbilityUnreleased: true } : withYield;
    const history: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation, mechanics }] of Object.entries(groups)) {
      if (!hasOverlayPlace(record, generation, rosters[group]?.formes)) continue;
      const values = settled.forme?.[id]?.[group] ?? {};
      // Read for every group, so a flag that is not a boolean fails in one without hidden abilities too.
      const flagged = hiddenIsUnreleased(id, showdown, generation, group, listed);
      const overlay: Record<string, unknown> = {};
      const put = (field: keyof Forme, value: unknown) => {
        if (!isDeepStrictEqual(value, snapshot[field])) overlay[field] = value;
      };

      if (values.types) put('types', values.types.value);

      const stats: Record<string, unknown> = { ...record.baseStats };
      for (const stat of STATS) if (values[`baseStats.${stat}`]) stats[stat] = values[`baseStats.${stat}`]!.value;
      put('baseStats', stats);

      const fromTable = fromGameTable(values['abilities.0']?.source);
      if (mechanics.abilities !== 'present' && !fromTable) {
        overlay.abilities = marker(mechanics.abilities === 'absent' ? 'did-not-exist' : 'no-source');
      } else {
        const abilities: Record<string, unknown> = { ...record.abilities };
        if (values['abilities.0']) {
          for (const slot of ['0', '1', 'H', 'S']) delete abilities[slot];
          for (const slot of ['0', '1', 'H', 'S']) if (values[`abilities.${slot}`]?.value) abilities[slot] = values[`abilities.${slot}`]!.value;
        }
        if (mechanics.hiddenAbilities !== 'present' && !(fromTable && mechanics.hiddenAbilities === 'not-in-sources')) {
          delete abilities.H;
          if (record.abilities.H) abilities.H = marker(mechanics.hiddenAbilities === 'absent' ? 'did-not-exist' : 'no-source');
        }
        put('abilities', abilities);
      }

      if (mechanics.hiddenAbilities !== 'present') {
        overlay.hiddenAbilityUnreleased = marker(mechanics.hiddenAbilities === 'absent' ? 'did-not-exist' : 'no-source');
      } else if ((ZA_GROUPS as readonly string[]).includes(group)) {
        // The dump says whether a forme has a hidden slot and not whether the game hands it out, so the flag has no source.
        const view = (overlay.abilities ?? snapshot.abilities) as Record<string, unknown> | undefined;
        if (view?.H && !isMissing(view.H)) overlay.hiddenAbilityUnreleased = marker('no-source');
        else if (snapshot.hiddenAbilityUnreleased !== undefined) overlay.hiddenAbilityUnreleased = marker('none-in-this-game');
      } else if (flagged) put('hiddenAbilityUnreleased', true);
      else if (snapshot.hiddenAbilityUnreleased !== undefined) overlay.hiddenAbilityUnreleased = marker('none-in-this-game');

      if (fromGameTable(values.evYield?.source)) put('evYield', values.evYield!.value);
      else if (mechanics.effortYield !== 'present') put('evYield', marker(mechanics.effortYield === 'absent' ? 'did-not-exist' : 'no-source'));
      else if (values.evYield) put('evYield', values.evYield.value);

      for (const field of FORME_TABLE_FIELDS) if (values[field]) put(field, values[field].value);

      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    outFormes[id] = Object.keys(history).length === 0 ? snapshot : { ...snapshot, history } as Forme;
  }

  const outSpecies: Record<string, Species> = {};
  const formeIds = new Map<string, string[]>();
  for (const f of Object.values(formes)) formeIds.set(f.species, [...(formeIds.get(f.species) ?? []), f.id]);
  for (const [id, source] of Object.entries(species)) {
    const record = withTable(source, settled.species?.[id]?.[SNAPSHOT_GROUP], SPECIES_TABLE_FIELDS);
    const history: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation, mechanics }] of Object.entries(groups)) {
      if (!hasSpeciesPlace(record, (formeIds.get(id) ?? []).map(f => formes[f]!), generation, rosters[group]?.formes)) continue;
      const values = settled.species?.[id]?.[group] ?? {};
      const overlay: Record<string, unknown> = {};
      for (const field of SPECIES_TABLE_FIELDS) {
        if (values[field] && !isDeepStrictEqual(values[field].value, record[field])) overlay[field] = values[field].value;
      }
      // The dump holds egg groups for the Z-A groups whether or not they have breeding, so its row stands for the field there. So does a PKHeX table.
      const eggs = values.eggGroups;
      if (mechanics.breeding !== 'present' && eggs?.source !== PKHEX_NAME && eggs?.source !== ZA_TEXTPORT_NAME) {
        overlay.eggGroups = marker(mechanics.breeding === 'absent' ? 'did-not-exist' : 'no-source');
      } else if (eggs && !isDeepStrictEqual([...eggs.value as string[]].sort(), [...record.eggGroups].sort())) overlay.eggGroups = eggs.value;
      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    outSpecies[id] = Object.keys(history).length === 0 ? record : { ...record, history } as Species;
  }
  return { formes: outFormes, species: outSpecies };
}
