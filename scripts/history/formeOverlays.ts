import { isDeepStrictEqual } from 'node:util';
import type { Forme, Species } from '../schema/species.ts';
import type { SnapshotValues } from './compare.ts';
import { hasOverlayPlace, hasSpeciesPlace, type Rosters } from './entityGate.ts';
import { maleOnlyHidden } from './hiddenAbility.ts';
import { marker } from './markers.ts';
import type { SettledFields } from './resolve.ts';

export interface FormeGroup {
  generation: number;
}
type Resolved = Readonly<Record<string, Readonly<Record<string, SettledFields>>>> | undefined;

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
/** In the order an overlay holds them. */
const FORME_FIELDS = ['types', 'baseStats', 'abilities', 'hiddenAbilityUnreleased', 'hiddenAbilityMaleOnly', 'evYield', 'baseExperience', 'baseFriendship', 'height', 'weight'] as const;
const SPECIES_FIELDS = ['catchRate', 'baseFriendship', 'growthRate', 'hatchCycles', 'genderRatio'] as const;

export interface FormeHistoryInput {
  formes: Readonly<Record<string, Forme>>;
  species: Readonly<Record<string, Species>>;
  /** In `version-groups.json` order. */
  groups: Readonly<Record<string, FormeGroup>>;
  /** A group with no `formes` roster reads every forme as present. */
  rosters: Rosters;
  /** `resolveHistory(...).values`: by entity, then group. */
  settled: { forme?: Resolved; species?: Resolved };
  /** `resolveHistory(...).snapshot`. */
  snapshot: SnapshotValues;
}

/** Puts a settled value that differs from the snapshot. An optional field the snapshot has with no value there holds `none-in-this-game` (spec 10.1). */
function diff(overlay: Record<string, unknown>, field: string, value: unknown, held: unknown): void {
  if (value === undefined) {
    if (held !== undefined) overlay[field] = marker('none-in-this-game');
  } else if (!isDeepStrictEqual(value, held)) overlay[field] = value;
}

/** Writes forme and species `history`: per version group where the entity is present, the settled fields that differ from the snapshot. */
export function buildFormeHistory({ formes, species, groups, rosters, settled, snapshot: corrections }: FormeHistoryInput) {
  const outFormes: Record<string, Forme> = {};
  for (const [id, record] of Object.entries(formes)) {
    const snapshot: Forme = corrections.forme[id] ? { ...record, ...corrections.forme[id] } : record;
    const history: Record<string, Record<string, unknown>> = {};
    const showdown = record.sourceIds.showdown;
    for (const [group, { generation }] of Object.entries(groups)) {
      if (!hasOverlayPlace(record, generation, rosters[group]?.formes)) continue;
      const values = settled.forme?.[id]?.[group] ?? {};
      const stats: Record<string, unknown> = { ...record.baseStats };
      for (const stat of STATS) if (values[`baseStats.${stat}`]) stats[stat] = values[`baseStats.${stat}`]!.value;
      const overlay: Record<string, unknown> = {};
      for (const field of FORME_FIELDS) {
        const spoke = field === 'baseStats' ? { value: stats }
          : field === 'hiddenAbilityMaleOnly' ? { value: showdown && maleOnlyHidden(showdown, generation, group) ? true : undefined }
          : values[field];
        if (spoke) diff(overlay, field, spoke.value, snapshot[field]);
      }
      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    outFormes[id] = Object.keys(history).length === 0 ? snapshot : { ...snapshot, history } as Forme;
  }

  const outSpecies: Record<string, Species> = {};
  const formeIds = new Map<string, string[]>();
  for (const f of Object.values(formes)) formeIds.set(f.species, [...(formeIds.get(f.species) ?? []), f.id]);
  for (const [id, source] of Object.entries(species)) {
    const record: Species = corrections.species[id] ? { ...source, ...corrections.species[id] } : source;
    const history: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation }] of Object.entries(groups)) {
      if (!hasSpeciesPlace(record, (formeIds.get(id) ?? []).map(f => formes[f]!), generation, rosters[group]?.formes)) continue;
      const values = settled.species?.[id]?.[group] ?? {};
      const overlay: Record<string, unknown> = {};
      for (const field of SPECIES_FIELDS) if (values[field]) diff(overlay, field, values[field].value, record[field]);
      const eggs = values.eggGroups?.value;
      if (eggs && !(Array.isArray(eggs) && isDeepStrictEqual([...eggs].sort(), [...record.eggGroups].sort()))) overlay.eggGroups = eggs;
      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    outSpecies[id] = Object.keys(history).length === 0 ? record : { ...record, history } as Species;
  }
  return { formes: outFormes, species: outSpecies };
}
