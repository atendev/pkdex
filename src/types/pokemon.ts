import type {
  SpeciesId, SpeciesName, Generation, PokemonType, StatTable,
  AbilityId, EggGroup,
  FormeType,
  EvolutionChainId,
  GrowthRate,
  GameId,
  Region
} from "./index.js";
import type { SpeciesTag } from "./tag.js";

/**
 * An ability slot on a Pokémon species.
 *
 * - Slot `1` — primary ability (always present)
 * - Slot `2` — secondary ability (may be absent)
 * - Slot `'H'` — hidden ability (unlocked via special methods)
 * - Slot `'S'` — special ability (form-specific, e.g. Zacian-Crowned)
 */
export interface AbilitySlot {
  /** Which ability slot this entry occupies. */
  slot: 1 | 2 | 'H' | 'S';
  ability: AbilityId;
}

/**
 * Index of all formes for a base species, keyed by forme slug.
 * Only present on the base forme entry — alternate formes do not repeat it.
 */
export type FormeIndex = Record<SpeciesId, {
  id: SpeciesId;
  name: SpeciesName;
  /** The kind of forme variation (regional, mega, cosmetic, etc.). */
  type: FormeType;
  /** The region this forme is associated with, if it's a regional variant. */
  region?: Region;
  /** Whether this forme has different battle stats, moves, or abilities from the base. */
  hasBattleDifferences: boolean;
  /** Whether this is a purely visual forme with no gameplay effect. */
  isCosmetic: boolean;
  /** Generation in which this forme was introduced. */
  introducedIn: Generation;
}>;

/** A single Pokédex flavor text entry from a specific game. */
export interface PokedexEntry {
  game: GameId;
  text: string;
}

/**
 * A single Pokémon species or forme entry in the Pokédex.
 *
 * Alternate formes (regional variants, Mega Evolutions, etc.) each have their own `Pokemon`
 * entry. Use `baseForme` to identify the canonical form and `formes` (on base formes only)
 * to enumerate all variants.
 */
export interface Pokemon {
  /** Unique slug identifier, e.g. `'bulbasaur'`, `'mr-mime'`, `'urshifu-single-strike'`. */
  id: SpeciesId;
  name: SpeciesName;
  /** Pokédex category, e.g. `'Seed Pokémon'`, `'Jellyfish Pokémon'`. */
  category: string;

  // Forms
  /**
   * Slug of the base forme for alternate formes (e.g. `'charizard'` for `'charizard-mega-x'`).
   * Absent on base formes themselves.
   */
  baseForme?: SpeciesId;
  /**
   * The name of this forme, if it has a distinct name from the base species. (Alolan, Galarian, Mega, etc.)
   * Absent on base formes themselves.
  */
  formeName?: string;
  /**
   * `true` if this is a cosmetic-only forme with no battle differences.
   * Cosmetic formes share learnsets, stats, and abilities with their base forme.
   */
  isCosmetic?: boolean;
  /**
   * All formes for this species, keyed by forme slug.
   * Only present on the base forme — absent on alternate formes.
   */
  formes?: FormeIndex;

  // Identity
  /** National Pokédex number (e.g. `1` for Bulbasaur). Shared across all formes of a species. */
  num: number;
  /** The sprite number to use for this species when generating urls. */
  spriteNum: number;
  /** Generation in which this species (or forme) was introduced. */
  generation: Generation;
  /** Classification tags such as `'legendary'`, `'mega'`, `'paradox'`. See {@link SPECIES_TAGS}. */
  tags: SpeciesTag[];
  /** In-game Pokédex flavor text entries from various games. */
  flavorTextEntries: PokedexEntry[];

  // Evolution Info
  /** ID of this species' evolution chain, if it belongs to one. */
  evolutionChain?: EvolutionChainId;

  // Battle Info
  /**
   * The Pokémon's types. Single-type Pokémon have a one-element tuple;
   * dual-types have two elements.
   */
  types: [PokemonType, PokemonType?];
  baseStats: StatTable;
  /**
   * Ability slots for this species. Up to four slots: two normal, one hidden, one special.
   * Most species have one or two normal abilities and one hidden ability.
   */
  abilities: [AbilitySlot, AbilitySlot?, AbilitySlot?, AbilitySlot?];
  /**
   * EV yield when this Pokémon is defeated. Only the stats that yield EVs are present;
   * omitted stats yield 0 EVs.
   */
  evYield: Partial<StatTable>;

  // Breeding & Physical Info
  /** Height in meters. */
  heightm?: number;
  /** Weight in kilograms. */
  weightkg?: number;
  /** Egg groups this species belongs to. */
  eggGroups: EggGroup[];
  /** Number of steps required to hatch an egg of this species. */
  hatchSteps: number;
  /**
   * Gender ratio as percentages that sum to 100, or `'genderless'` for species with no gender.
   *
   * @example
   * { M: 87.5, F: 12.5 } // Starter Pokémon
   * { M: 0, F: 100 }     // Chansey
   * 'genderless'          // Magnemite
   */
  genderRatio: {
    M: number;
    F: number;
  } | 'genderless';
  /** Catch rate (0–255). Higher = easier to catch. */
  catchRate: number;
  /** Base experience yield when defeated. */
  baseExp: number;
  /** Base friendship/happiness value when first obtained (0–255). */
  baseFriendship: number;
  /** Experience group that determines how quickly this species levels up. */
  growthRate?: GrowthRate;
}
