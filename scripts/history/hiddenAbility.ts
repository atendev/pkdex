import type { ExceptionSet } from '../pipeline/exceptions.ts';
import { loadBase, type Base } from './base.ts';
import { PKMN_MODS } from './mods.ts';

interface PkmnSpecies {
  unreleasedHidden?: unknown;
  maleOnlyHidden?: boolean;
  abilities?: Readonly<Record<string, string | undefined>>;
}

const bases = new Map<number, Base>();
const baseOf = (generation: number) => bases.get(generation) ?? bases.set(generation, loadBase(generation)).get(generation)!;

/** The group's `@pkmn` species entry: the generation's value, then the group's mod. */
export function pkmnSpecies(showdown: string, generation: number, versionGroup: string) {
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

/** `maleOnlyHidden` of the group's resolved `@pkmn` entry: only a male can have the hidden ability. */
export function maleOnlyHidden(showdown: string, generation: number, versionGroup: string): boolean {
  // Older gen mods inherit the Gen 5 flag, but had no hidden abilities.
  if (generation < 5) return false;
  const { entry, mod } = pkmnSpecies(showdown, generation, versionGroup);
  return (mod && 'maleOnlyHidden' in mod ? mod.maleOnlyHidden : entry?.maleOnlyHidden) === true;
}

/** The key of `exceptions/unreleased-hidden.json`: one forme in one group, where a cited source says no game of the group released the hidden slot. */
export const unreleasedHiddenKey = (formeId: string, versionGroup: string) => `forme:${formeId}:hiddenAbilityUnreleased:${versionGroup}`;

/** The `@pkmn` flag or an `exceptions/unreleased-hidden.json` entry. A listed key is marked used. */
export function hiddenIsUnreleased(formeId: string, showdown: string | undefined, generation: number, versionGroup: string, listed?: Pick<ExceptionSet, 'allows'>): boolean {
  const curated = listed?.allows(unreleasedHiddenKey(formeId, versionGroup)) ?? false;
  return (showdown ? unreleasedHidden(showdown, generation, versionGroup) : false) || curated;
}
