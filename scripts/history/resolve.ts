import { isDeepStrictEqual } from 'node:util';
import type { Comparison, ConflictKind } from './conflicts';
import type { ALMARS_NAME } from './almars';
import type { GranularityRecord } from './granularity';
import type { ModId } from './mods';
import type { PKHEX_NAME } from './pkhex';
import type { PRET_NAME } from './pret';
import type { SEREBII_NAME } from './serebii';
import type { XDCODE_NAME } from './xdCode';
import type { ZA_SOURCE } from './zaMod';
import type { ZA_TEXTPORT_NAME } from './zaTextport';

/** The source of a `no-source` marker in a place no source settles. */
export const UNSOURCED = 'unsourced';
/** The source of a value the Legends: Arceus move pages and descriptions state. */
export const ARCEUS_PAGES = 'legends-arceus pages';

/** Who gave a settled value. `mechanics` is a marker for something the group's game does not have. */
export type Source =
  | '@pkmn' | 'pokeapi' | 'mechanics' | typeof UNSOURCED | typeof ARCEUS_PAGES | ModId
  | typeof ALMARS_NAME | typeof PKHEX_NAME | typeof PRET_NAME | typeof SEREBII_NAME | typeof XDCODE_NAME | typeof ZA_SOURCE | typeof ZA_TEXTPORT_NAME;

export interface ValueLayers<T> {
  kind: ConflictKind;
  id: string;
  fieldPath: string;
  versionGroup: string;
  /** The `@pkmn` value for the group's generation. */
  base: T;
  /** Set when a conflict entry names PokeAPI the winner: its reference-group value replaces `base` for the generation. */
  override?: { value: T };
  /** Set when PokeAPI at this group differs from the generation's reference group. */
  difference?: { value: T };
  /** Set when the group's mod overrides the field. */
  mod?: { source: Source; value: T };
}

export interface ResolvedValue<T> {
  value: T;
  /** Present when the mod and the PokeAPI difference both set the value and disagree. */
  comparison?: Comparison;
}

/** One value per (entity, version group): the base (or the PokeAPI override of it), then the PokeAPI difference, then the mod. */
export function resolveValue<T>(layers: ValueLayers<T>, granularity: GranularityRecord): ResolvedValue<T> {
  const { kind, id, fieldPath, versionGroup, base, override, difference, mod } = layers;
  if (difference || mod) granularity.note(`${kind}.${fieldPath}`, versionGroup);
  const value = mod ? mod.value : difference ? difference.value : override ? override.value : base;
  if (!mod || !difference || isDeepStrictEqual(mod.value, difference.value)) return { value };
  return { value, comparison: { kind, id, fieldPath, versionGroup, a: { source: mod.source, value: mod.value }, b: { source: 'pokeapi', value: difference.value } } };
}

/** The one value the sources give a field after precedence, with the source it came from. */
export interface Settled {
  value: unknown;
  source: Source;
}

/** The settled fields of one entity in one version group, by field path. */
export type SettledFields = Readonly<Record<string, Settled>>;

export const settledValues = (fields: SettledFields | undefined): Record<string, unknown> | undefined =>
  fields && Object.fromEntries(Object.entries(fields).map(([path, { value }]) => [path, value]));
