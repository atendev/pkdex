import type { EggGroup, EvolutionTrigger, GameId, Generation, ItemId, LearnMethod, MoveCategory, MoveId, MoveTarget, PokedexId, PokemonType, Region, SpeciesId, StatKey, VersionGroupName } from "./index.js";
import type { AbilityTag, MoveTag, SpeciesTag } from "./tag.js";
import type { ItemAvailability, ItemCategory, ItemPocket } from "./item.js";
import type { SpriteSource, SpriteVariant } from "./sprite.js";

/**
 * A negated string filter value. Equivalent to wrapping a value in `{ not: T }`.
 *
 * @example
 * // Exclude Fire-type Pokémon
 * dex.getAllPokemon({ type: '!Fire' });
 */
export type Excluded<T extends string> = `!${T}`;

/**
 * Object wrapper for negating any filter value (including non-strings).
 *
 * @example
 * dex.getAllPokemon({ generation: { not: 1 } });
 */
export type NotWrapper<T> = { not: T };

/**
 * A single filterable value, optionally negated.
 *
 * - For strings: use `'!value'` or `{ not: 'value' }` to negate.
 * - For non-strings: use `{ not: value }` to negate.
 *
 * @example
 * type F = FilterValue<PokemonType>;
 * // Valid: 'Fire' | '!Fire' | { not: 'Fire' }
 */
export type FilterValue<T> = T extends string
  ? T | Excluded<T> | NotWrapper<T>
  : T | NotWrapper<T>;

/**
 * A filter expression for a single field. Can be:
 * - A single {@link FilterValue} — the field must match.
 * - An array of {@link FilterValue} — all entries must match (AND semantics across the array).
 *   Nest an array inside to express AND within a multi-value field
 *   (e.g. Pokémon must have *both* types).
 *
 * Negation (`'!value'` or `{ not: value }`) inverts the individual entry.
 *
 * @example
 * // Pokémon that are Fire-type
 * { type: 'Fire' }
 *
 * @example
 * // Pokémon that are NOT Fire-type
 * { type: '!Fire' }
 *
 * @example
 * // Pokémon that are both Fire AND Flying (dual-type match)
 * { type: [['Fire', 'Flying']] }
 *
 * @example
 * // Pokémon that are Fire OR Water
 * { type: ['Fire', 'Water'] }
 */
export type FilterField<T> = FilterValue<T> | FilterValue<T>[];

/**
 * Filter options for {@link Dex.getAllPokemon}.
 *
 * All fields are optional and ANDed together. For negation or OR logic within a field,
 * see {@link FilterField}.
 */
export interface PokemonFilter {
  /** Match by species name or slug. */
  name?: FilterField<string>;
  /** Match by base species slug (e.g. `'charizard'` matches `'charizard-mega-x'`). */
  baseSpecies?: FilterField<SpeciesId>;
  /** Match by type. Use a nested array for dual-type AND match. */
  type?: FilterField<PokemonType>;
  /** Match by egg group. */
  eggGroup?: FilterField<EggGroup>;
  /** Match by generation introduced. */
  generation?: FilterField<Generation>;
  /** Match by species tag. See {@link SPECIES_TAGS}. */
  tags?: FilterField<SpeciesTag>;

  /** `true` = legendaries only, `false` = exclude legendaries. */
  isLegendary?: boolean;
  /** `true` = Mega Evolutions only, `false` = exclude Megas. */
  isMega?: boolean;
  /** `true` = Paradox Pokémon only, `false` = exclude Paradox forms. */
  isParadox?: boolean;
  /** `true` = Mythicals only, `false` = exclude Mythicals. */
  isMythical?: boolean;
  /** `true` = Baby Pokémon only, `false` = exclude Baby Pokémon. */
  isBaby?: boolean;
  /** `true` = cosmetic formes only, `false` = exclude cosmetic formes. */
  isCosmetic?: boolean;
}

/**
 * Filter options for {@link Dex.getAllMoves}.
 *
 * All fields are optional and ANDed together.
 */
export interface MoveFilter {
  /** Match by move name. */
  name?: FilterField<string>;
  /** Match by move type. */
  type?: FilterField<PokemonType>;
  /** Match by damage category (`'Physical'`, `'Special'`, or `'Status'`). */
  category?: FilterField<MoveCategory>;
  /** Match by move tag. See {@link MOVE_TAGS}. */
  tags?: FilterField<MoveTag>;
  /** Match by generation introduced. */
  generation?: FilterField<Generation>;
  /** Match by target selector. */
  target?: FilterField<MoveTarget>;

  /** Minimum base power (inclusive). Moves with `null` power are treated as 0. */
  minPower?: number;
  /** Maximum base power (inclusive). Moves with `null` power are treated as 0. */
  maxPower?: number;
  /** Exact priority value. */
  priority?: number;
  /** Minimum priority (inclusive). */
  priorityMin?: number;
  /** Maximum priority (inclusive). */
  priorityMax?: number;
}

/**
 * Filter options for {@link Dex.getAllItems}.
 *
 * All fields are optional and ANDed together.
 */
export interface ItemFilter {
  /** Match by item name. */
  name?: FilterField<string>;
  /** Match by PokeAPI item category. */
  category?: FilterField<ItemCategory>;
  /** Match by PokeAPI item pocket. */
  pocket?: FilterField<ItemPocket>;
  /** Match by PokeAPI item attribute. */
  attributes?: FilterField<string>;
  /** Match by @pkmn availability. */
  availability?: FilterField<ItemAvailability>;
  /** Match by generation introduced. */
  introducedIn?: FilterField<Generation>;
}

/**
 * Filter options for {@link Dex.getAllAbilities}.
 *
 * All fields are optional and ANDed together.
 */
export interface AbilityFilter {
  /** Match by ability name. */
  name?: FilterField<string>;
  /** Match by ability tag. See {@link ABILITY_TAGS}. */
  tags?: FilterField<AbilityTag>;
  /** Match by generation introduced. */
  generation?: FilterField<Generation>;
}

/**
 * Filter options for {@link Dex.getAllNatures}.
 *
 * All fields are optional and ANDed together.
 */
export interface NatureFilter {
  /** Match by nature name. */
  name?: FilterField<string>;
  /** Match by the stat this nature boosts by 10%. */
  increased?: FilterField<StatKey>;
  /** Match by the stat this nature reduces by 10%. */
  decreased?: FilterField<StatKey>;
  /** `true` = neutral natures only (no stat change), `false` = exclude neutral natures. */
  neutral?: boolean;
}

/**
 * Filter options for {@link Dex.getAllTypes}.
 *
 * All fields are optional and ANDed together.
 */
export interface TypeFilter {
  /** Match by type name. */
  type?: FilterField<PokemonType>;
  /** Match by generation introduced. */
  generation?: FilterField<Generation>;
  /** Match types that are weak to the given type(s). */
  weaknesses?: FilterField<PokemonType>;
  /** Match types that resist the given type(s). */
  resistances?: FilterField<PokemonType>;
  /** Match types that are immune to the given type(s). */
  immunities?: FilterField<PokemonType>;
}

/**
 * Filter options for {@link Dex.getAllEvolutions}.
 *
 * All fields are optional and ANDed together.
 */
export interface EvolutionChainFilter {
  /** Match chains that contain the given species anywhere in `allSpecies`. */
  species?: FilterField<SpeciesId>;
  /** Match chains that require a specific baby trigger item. */
  babyTriggerItem?: FilterField<ItemId>;
}

/**
 * Filter options for {@link Dex.getAllLearnsets}.
 *
 * All fields are optional and ANDed together. Record-level filters (`move`, `method`,
 * `generation`, `game`) require at least one matching move record within the learnset —
 * they do not strip individual records. Use {@link Dex.getLearnset} to get filtered records.
 */
export interface LearnsetFilter {
  /** Match by species slug. */
  species?: FilterField<SpeciesId>;
  /** Match learnsets that contain the given move. */
  move?: FilterField<MoveId>;
  /** Match learnsets that include at least one record with this learn method. */
  method?: FilterField<LearnMethod>;
  /** Match learnsets that include at least one record from this generation. */
  generation?: FilterField<Generation>;
  /** Match learnsets that include at least one record from this game. */
  game?: FilterField<GameId>;
  /** Match learnsets that include at least one record from this version group. */
  versionGroup?: FilterField<VersionGroupName>;
}

/**
 * Filter options for {@link Dex.getAllLocations}.
 *
 * All fields are optional and ANDed together.
 */
export interface LocationFilter {
  /** Match by location name. */
  name?: FilterField<string>;
  /** Match by region. */
  region?: FilterField<Region>;
  /** Match locations available in the given game. */
  game?: FilterField<GameId>;
  /** Match locations where the given species appears in any area encounter. */
  species?: FilterField<SpeciesId>;
}

/**
 * Filter options for {@link Dex.getAllSprites}.
 *
 * All fields are optional and ANDed together.
 */
export interface SpriteFilter {
  /** Match by species slug. */
  slug?: FilterField<SpeciesId>;
  /** Match by sprite source (e.g. `'showdown'`, `'home'`, `'official-artwork'`). */
  source?: FilterField<SpriteSource>;
  /** Match by sprite variant (e.g. `'default'`, `'shiny'`, `'back'`). */
  variant?: FilterField<SpriteVariant>;
}


export interface PokedexFilter {
  /** Match by Pokédex name. */
  name?: FilterField<string>;
  /** Match by generation. */
  generation?: FilterField<Generation>;
  /** Match by region. */
  region?: FilterField<Region>;
  /** Match by whether the Pokédex is for the main series games. */
  isMainSeries?: boolean;
  /** Match by whether the Pokédex is for DLC content. */
  isDLC?: boolean;
  /** Match by parent Pokédex ID (e.g. 'galar' matches 'isle-of-armor'). */
  parentPokedex?: FilterField<PokedexId>;
  /** Match by version group(s) associated with the Pokédex. */
  versionGroup?: FilterField<VersionGroupName>;
  /** Match by game(s) associated with the Pokédex. */
  games?: FilterField<GameId>;
  /** Match Pokédexes that contain the given species in their entries. Note: this requires an exact match. eg: rattata will not match rattata-alola */
  includes: FilterField<SpeciesId>;
}

export interface GameFilter {
  /** Match by game name. */
  name?: FilterField<string>;
  /** Match by generation. */
  generation?: FilterField<Generation>;
  /** Match by region. */
  region?: FilterField<Region>;
  /** Match by version group(s) associated with the game. */
  versionGroup?: FilterField<VersionGroupName>;
}

export interface VersionGroupFilter {
  /** Match by version group name. */
  name?: FilterField<VersionGroupName>;
  /** Match by generation. */
  generation?: FilterField<Generation>;
  /** Match by region. */
  region?: FilterField<Region>;
  /** Match by game(s) associated with the version group. */
  game?: FilterField<GameId>;
}
