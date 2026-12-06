import { isDeepStrictEqual } from 'node:util';
import type { Comparison, ConflictKind } from './conflicts';
import type { GranularityRecord } from './granularity';

export interface ValueLayers<T> {
  kind: ConflictKind;
  id: string;
  fieldPath: string;
  versionGroup: string;
  /** The `@pkmn` value for the group's generation. */
  base: T;
  /** Set when PokeAPI at this group differs from the generation's reference group. */
  difference?: { value: T };
  /** Set when the group's mod overrides the field. */
  mod?: { source: string; value: T };
}

export interface ResolvedValue<T> {
  value: T;
  /** Present when the mod and the PokeAPI difference both set the value and disagree. */
  comparison?: Comparison;
}

/** One value per (entity, version group): the base, then the PokeAPI difference, then the mod. */
export function resolveValue<T>(layers: ValueLayers<T>, granularity: GranularityRecord): ResolvedValue<T> {
  const { kind, id, fieldPath, versionGroup, base, difference, mod } = layers;
  if (difference || mod) granularity.note(`${kind}.${fieldPath}`, versionGroup);
  const value = mod ? mod.value : difference ? difference.value : base;
  if (!mod || !difference || isDeepStrictEqual(mod.value, difference.value)) return { value };
  return { value, comparison: { kind, id, fieldPath, versionGroup, a: { source: mod.source, value: mod.value }, b: { source: 'pokeapi', value: difference.value } } };
}
