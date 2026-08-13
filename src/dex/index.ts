import { PARENT_DEXES, type Ability, type AbilityFilter, type EvolutionChain, type EvolutionChainFilter, type FilterField, type FilterValue, type Game, type GameFilter, type GameId, type Generation, type Item, type ItemFilter, type ItemId, type ItemSpriteRef, type LearnMethod, type Learnset, type LearnsetFilter, type Location, type LocationFilter, type LocationId, type Move, type MoveFilter, type MoveId, type Nature, type NatureFilter, type NotWrapper, type Pokedex, type PokedexFilter, type Pokemon, type PokemonFilter, type SpeciesId, type SpeciesTag, type SpriteFilter, type SpriteRef, type SpriteSource, type Type, type TypeFilter, type VersionGroupFilter, type VersionGroupName } from "../types/index.js";
import pokemonData      from "../../data/pokemon.json" with { type: "json" };
import movesData        from "../../data/moves.json" with { type: "json" };
import itemsData        from "../../data/items.json" with { type: "json" };
import evolutionsData   from "../../data/evolutions.json" with { type: "json" };
import abilitiesData    from "../../data/abilities.json" with { type: "json" };
import learnsetsData    from "../../data/learnsets.json" with { type: "json" };
import naturesData      from "../../data/natures.json" with { type: "json" };
import typesData        from "../../data/types.json" with { type: "json" };
import locationsData    from "../../data/locations.json" with { type: "json" };
import spritesData      from "../../data/sprites.json" with { type: "json" };
import itemSpritesData  from "../../data/item-sprites.json" with { type: "json" };
import pokedexData      from "../../data/pokedexes.json" with { type: "json" };
import gamesData        from "../../data/games.json" with { type: "json" };

const pokemon       = pokemonData       as unknown as Record<string, Pokemon>;
const moves         = movesData         as unknown as Record<string, Move>;
const items         = itemsData         as unknown as Record<string, Item>;
const evolutions    = evolutionsData    as unknown as Record<string, EvolutionChain>;
const abilities     = abilitiesData     as unknown as Record<string, Ability>;
const learnsets     = learnsetsData     as unknown as Record<string, Learnset>;
const natures       = naturesData       as unknown as Record<string, Nature>;
const types         = typesData         as unknown as Record<string, Type>;
const locations     = locationsData     as unknown as Record<string, Location>;
const sprites       = spritesData       as unknown as Record<string, SpriteRef[]>;
const itemSprites   = itemSpritesData   as unknown as Record<string, ItemSpriteRef[]>;
const pokedexes     = pokedexData       as unknown as Record<string, Pokedex>;
const games         = gamesData         as unknown as Record<string, Game>;

/**
 * Main Pokédex interface. All methods are static — no instantiation needed.
 *
 * Data is bundled at import time and available immediately.
 *
 * @example
 * const bulbasaur = Dex.getPokemon('bulbasaur');
 * const fireMoves = Dex.getAllMoves({ type: 'Fire' });
 * const gen1Locations = Dex.getAllLocations({ generation: 1 });
 * const charmanderLearnset = Dex.getLearnset('charmander');
 */
export class Dex {
  private constructor() {}

  /* ------------------------- GENERIC FILTER HELPERS ------------------------- */

  /**
   * Normalize a value for case-insensitive comparison.
   * Strings are lowercased; all other values pass through unchanged.
   *
   * @internal
   */
  private static _normalize(value: unknown): unknown {
    return typeof value === 'string' ? value.toLowerCase() : value;
  }

  /**
   * Return `true` if `field` equals `value` (case-insensitive for strings).
   *
   * @internal
   */
  private static _is<T>(field: T, value: T): boolean {
    return Dex._normalize(field) === Dex._normalize(value);
  }

  /**
   * Return `true` if `field` contains **all** of `values` (AND match, case-insensitive).
   *
   * @internal
   */
  private static _hasAll<T>(field: T[], values: T[]): boolean {
    const normalizedField = field.map(v => Dex._normalize(v));
    return values.every(v => normalizedField.includes(Dex._normalize(v)));
  }

  /**
   * Return `true` if `field` falls within the inclusive `[min, max]` range.
   * Omit either bound to leave it unconstrained.
   *
   * @internal
   */
  private static _inRange(field: number, min?: number, max?: number): boolean {
    if (min !== undefined && field < min) return false;
    if (max !== undefined && field > max) return false;
    return true;
  }

  /**
   * Return `true` if `value` is a negation filter — either a `{ not: T }` wrapper
   * or a string prefixed with `'!'`.
   *
   * @internal
   */
  private static _isExcluded<T>(value: FilterValue<T>): boolean {
    if (typeof value === 'object' && value !== null && 'not' in value) return true;
    if (typeof value === 'string' && value.startsWith('!')) return true;
    return false;
  }

  /**
   * Unwrap a {@link FilterValue} to its inner value, stripping any negation wrapper.
   *
   * @internal
   */
  private static _unwrap<T>(value: FilterValue<T>): T {
    if (typeof value === 'object' && value !== null && 'not' in value) {
      return (value as NotWrapper<T>).not;
    }
    if (typeof value === 'string' && value.startsWith('!')) {
      return value.slice(1) as T;
    }
    return value as T;
  }

  /**
   * Evaluate a {@link FilterField} against an array of actual values.
   *
   * Each option in the filter is evaluated independently and all must pass (AND semantics
   * across options). Within a single option, all values must be present in `field`. Negated
   * options invert the match.
   *
   * @param field - The actual values on the data record.
   * @param filter - The filter expression to evaluate.
   * @internal
   */
  private static _evaluate<T>(field: T[], filter: FilterField<T>): boolean {
    const options = Array.isArray(filter) ? filter : [filter];

    return options.every(option => {
      const exclude = Dex._isExcluded(option);
      const actual = Dex._unwrap(option);
      const values = Array.isArray(actual) ? actual : [actual];
      const matches = values.every(v =>
        (field as unknown[]).some(f => Dex._normalize(f) === Dex._normalize(v))
      );
      return exclude ? !matches : matches;
    });
  }

  /* ------------------------------- PUBLIC API ------------------------------- */

  /* --------------------------------- POKEMON -------------------------------- */

  /**
   * Get a single Pokémon by name or slug (case-insensitive).
   *
   * @param name - Species or form slug, e.g. `'bulbasaur'` or `'charizard-mega-x'`.
   * @returns The matching {@link Pokemon}, or `undefined` if not found.
   *
   * @example
   * const pika = Dex.getPokemon('pikachu');
   */
  static getPokemon(name: string): Pokemon | undefined {
    return pokemon[name.toLowerCase()];
  }

  /**
   * Get all Pokémon, optionally filtered.
   *
   * Filter fields are ANDed together. Within a field, use an array of values for OR semantics,
   * or a nested array for AND (e.g. must have both types). Prefix a string value with `'!'`
   * or wrap it in `{ not: value }` to negate.
   *
   * @param filter - Optional {@link PokemonFilter}. Omit to return all Pokémon.
   * @returns Array of matching {@link Pokemon}.
   *
   * @example
   * // All Fire-type Pokémon introduced in Gen 1
   * Dex.getAllPokemon({ type: 'Fire', generation: 1 });
   *
   * @example
   * // Dual Fire/Flying types
   * Dex.getAllPokemon({ type: [['Fire', 'Flying']] });
   *
   * @example
   * // Exclude legendaries
   * Dex.getAllPokemon({ isLegendary: false });
   */
  static getAllPokemon(filter?: PokemonFilter): Pokemon[] {
    return Object.values(pokemon).filter(p => {
      if (!filter) return true;

      if (filter.name           && !Dex._evaluate([p.name], filter.name)) return false;
      if (filter.baseSpecies    && !Dex._evaluate([p.baseForme], filter.baseSpecies)) return false;
      if (filter.type           && !Dex._evaluate(p.types, filter.type)) return false;
      if (filter.eggGroup       && !Dex._evaluate(p.eggGroups, filter.eggGroup)) return false;
      if (filter.generation     && !Dex._evaluate([p.generation], filter.generation)) return false;
      if (filter.tags           && !Dex._evaluate(p.tags, filter.tags)) return false;

      if (filter.isLegendary !== undefined    && Dex._hasAll(p.tags, ['legendary'] as SpeciesTag[]) !== filter.isLegendary) return false;
      if (filter.isMega !== undefined         && Dex._hasAll(p.tags, ['mega'] as SpeciesTag[]) !== filter.isMega) return false;
      if (filter.isParadox !== undefined      && Dex._hasAll(p.tags, ['paradox'] as SpeciesTag[]) !== filter.isParadox) return false;
      if (filter.isMythical !== undefined     && Dex._hasAll(p.tags, ['mythical'] as SpeciesTag[]) !== filter.isMythical) return false;
      if (filter.isBaby !== undefined         && Dex._hasAll(p.tags, ['baby'] as SpeciesTag[]) !== filter.isBaby) return false;
      if (filter.isCosmetic !== undefined     && Dex._hasAll(p.tags, ['cosmetic'] as SpeciesTag[]) !== filter.isCosmetic) return false;
      return true;
    });
  }

  /* ---------------------------------- MOVES --------------------------------- */

  /**
   * Get a single move by its slug (case-sensitive).
   *
   * @param id - Move slug, e.g. `'flamethrower'`.
   * @returns The matching {@link Move}, or `null` if not found.
   *
   * @example
   * const tackle = Dex.getMove('tackle');
   */
  static getMove(id: string): Move | null {
    return moves[id] ?? null;
  }

  /**
   * Get all moves, optionally filtered.
   *
   * Supports negation via `'!value'` or `{ not: value }`. Power and priority can be
   * constrained with range fields (`minPower`, `maxPower`, `priorityMin`, `priorityMax`).
   *
   * @param filter - Optional {@link MoveFilter}. Omit to return all moves.
   * @returns Array of matching {@link Move}.
   *
   * @example
   * // All special Fire moves with at least 90 power
   * Dex.getAllMoves({ type: 'Fire', category: 'Special', minPower: 90 });
   *
   * @example
   * // Priority moves (priority > 0)
   * Dex.getAllMoves({ priorityMin: 1 });
   */
  static getAllMoves(filter?: MoveFilter): Move[] {
    return Object.values(moves).filter(m => {
      if (!filter) return true;

      if (filter.name           && !Dex._evaluate([m.name], filter.name)) return false;
      if (filter.type           && !Dex._evaluate([m.type], filter.type)) return false;
      if (filter.category       && !Dex._evaluate([m.category], filter.category)) return false;
      if (filter.tags           && !Dex._evaluate(m.tags, filter.tags)) return false;
      if (filter.generation     && !Dex._evaluate([m.generation], filter.generation)) return false;
      if (filter.target         && !Dex._evaluate([m.target], filter.target)) return false;

      if (filter.minPower       && !Dex._inRange(m.power ?? 0, filter.minPower, undefined)) return false;
      if (filter.maxPower       && !Dex._inRange(m.power ?? 0, undefined, filter.maxPower)) return false;
      if (filter.priority !== undefined && !Dex._is(m.priority, filter.priority)) return false;
      if (filter.priorityMin !== undefined || filter.priorityMax !== undefined) {
        if (!Dex._inRange(m.priority, filter.priorityMin, filter.priorityMax)) return false;
      }
      return true;
    });
  }

  /* ---------------------------------- ITEMS --------------------------------- */

  /**
   * Get a single item by its slug (case-sensitive).
   *
   * @param id - Item slug, e.g. `'leftovers'`.
   * @returns The matching {@link Item}, or `null` if not found.
   *
   * @example
   * const choiceScarf = Dex.getItem('choice-scarf');
   */
  static getItem(id: string): Item | null {
    return items[id] ?? null;
  }

  /**
   * Get all items, optionally filtered.
   *
   * @param filter - Optional {@link ItemFilter}. Omit to return all items.
   * @returns Array of matching {@link Item}.
   *
   * @example
   * // All berries introduced in Gen 2
   * Dex.getAllItems({ category: 'Berries', generation: 2 });
   */
  static getAllItems(filter?: ItemFilter): Item[] {
    return Object.values(items).filter(i => {
      if (!filter) return true;
      if (filter.name           && !Dex._evaluate([i.name], filter.name)) return false;
      if (filter.category       && !Dex._evaluate([i.category], filter.category)) return false;
      if (filter.tags           && !Dex._evaluate(i.tags, filter.tags)) return false;
      if (filter.generation     && !Dex._evaluate([i.generation], filter.generation)) return false;
      return true;
    });
  }

  /* -------------------------------- ABILITIES ------------------------------- */

  /**
   * Get a single ability by its slug (case-sensitive).
   *
   * @param id - Ability slug, e.g. `'speed-boost'`.
   * @returns The matching {@link Ability}, or `null` if not found.
   *
   * @example
   * const intimidate = Dex.getAbility('intimidate');
   */
  static getAbility(id: string): Ability | null {
    return abilities[id] ?? null;
  }

  /**
   * Get all abilities, optionally filtered.
   *
   * @param filter - Optional {@link AbilityFilter}. Omit to return all abilities.
   * @returns Array of matching {@link Ability}.
   *
   * @example
   * // All abilities added in Gen 3
   * Dex.getAllAbilities({ generation: 3 });
   */
  static getAllAbilities(filter?: AbilityFilter): Ability[] {
    return Object.values(abilities).filter(a => {
      if (!filter) return true;
      if (filter.name           && !Dex._evaluate([a.name], filter.name)) return false;
      if (filter.tags           && !Dex._evaluate(a.tags, filter.tags)) return false;
      if (filter.generation     && !Dex._evaluate([a.generation], filter.generation)) return false;
      return true;
    });
  }

  /* --------------------------------- NATURES -------------------------------- */

  /**
   * Get a single nature by its slug (case-sensitive).
   *
   * @param id - Nature slug, e.g. `'timid'`.
   * @returns The matching {@link Nature}, or `null` if not found.
   *
   * @example
   * const modest = Dex.getNature('modest');
   */
  static getNature(id: string): Nature | null {
    return natures[id] ?? null;
  }

  /**
   * Get all natures, optionally filtered.
   *
   * Use `neutral: true` to return natures where the increased and decreased stats are the same
   * (i.e. no net stat change).
   *
   * @param filter - Optional {@link NatureFilter}. Omit to return all natures.
   * @returns Array of matching {@link Nature}.
   *
   * @example
   * // Natures that boost Speed
   * Dex.getAllNatures({ increased: 'speed' });
   *
   * @example
   * // Only neutral natures (no stat change)
   * Dex.getAllNatures({ neutral: true });
   */
  static getAllNatures(filter?: NatureFilter): Nature[] {
    return Object.values(natures).filter(n => {
      if (!filter) return true;
      if (filter.name           && !Dex._evaluate([n.name], filter.name)) return false;
      if (filter.increased      && !Dex._evaluate([n.increased], filter.increased)) return false;
      if (filter.decreased      && !Dex._evaluate([n.decreased], filter.decreased)) return false;
      if (filter.neutral !== undefined && n.increased === n.decreased !== filter.neutral) return false;
      return true;
    });
  }

  /* ---------------------------------- TYPES --------------------------------- */

  /**
   * Get a single type by its slug (case-sensitive).
   *
   * @param id - Type slug, e.g. `'fire'`.
   * @returns The matching {@link Type}, or `null` if not found.
   *
   * @example
   * const dragon = Dex.getType('dragon');
   */
  static getType(id: string): Type | null {
    return types[id] ?? null;
  }

  /**
   * Get all types, optionally filtered by name, generation, or matchup arrays
   * (weaknesses, resistances, immunities).
   *
   * @param filter - Optional {@link TypeFilter}. Omit to return all types.
   * @returns Array of matching {@link Type}.
   *
   * @example
   * // Types that are weak to Fire
   * Dex.getAllTypes({ weaknesses: 'Fire' });
   *
   * @example
   * // Types immune to Ground
   * Dex.getAllTypes({ immunities: 'Ground' });
   */
  static getAllTypes(filter?: TypeFilter): Type[] {
    return Object.values(types).filter(t => {
      if (!filter) return true;
      if (filter.type           && !Dex._evaluate([t.name], filter.type)) return false;
      if (filter.generation     && !Dex._evaluate([t.generation], filter.generation)) return false;
      if (filter.weaknesses     && !Dex._evaluate(t.weaknesses, filter.weaknesses)) return false;
      if (filter.resistances    && !Dex._evaluate(t.resistances, filter.resistances)) return false;
      if (filter.immunities     && !Dex._evaluate(t.immunities, filter.immunities)) return false;
      return true;
    });
  }

  /* ---------------------------- EVOLUTION CHAINS ---------------------------- */

  /**
   * Find the evolution chain that contains the given species.
   *
   * Searches all chains for a matching entry in `allSpecies`.
   *
   * @param name - Species slug to search for, e.g. `'charmeleon'`.
   * @returns The {@link EvolutionChain} containing that species, or `null` if not found.
   *
   * @example
   * const chain = Dex.getEvolution('charmeleon'); // returns the Charmander chain
   */
  static getEvolution(name: SpeciesId): EvolutionChain | null {
    return Object.values(evolutions).find(chain => chain.allSpecies.some(s => s === name)) ?? null;
  }

  /**
   * Get all evolution chains, optionally filtered.
   *
   * @param filter - Optional {@link EvolutionChainFilter}. Omit to return all chains.
   * @returns Array of matching {@link EvolutionChain}.
   *
   * @example
   * // Chains that include Eevee or any of its evolutions
   * Dex.getAllEvolutions({ species: 'eevee' });
   */
  static getAllEvolutions(filter?: EvolutionChainFilter): EvolutionChain[] {
    return Object.values(evolutions).filter(chain => {
      if (!filter) return true;

      if (filter.species         && !Dex._evaluate(chain.allSpecies, filter.species)) return false;
      if (filter.babyTriggerItem && !Dex._evaluate([chain.babyTriggerItem], filter.babyTriggerItem)) return false;
      return true;
    });
  }

  /* -------------------------------- LEARNSETS ------------------------------- */

  /**
   * Get the learnset for a species, optionally filtered to specific records.
   *
   * For alternate formes, the lookup automatically falls back to the base forme's learnset.
   * All options are ANDed together — only records matching every provided filter are included.
   *
   * @param species - Species slug, e.g. `'pikachu'` or `'charizard-mega-x'`.
   * @param options.generation - Include only records from this generation.
   * @param options.game - Include only records from this game.
   * @param options.method - Include only records with this learn method.
   * @param options.versionGroup - Include only records from this version group.
   * @returns The {@link Learnset} for the species, or `null` if the species is unknown.
   *
   * @example
   * // Full learnset for Bulbasaur
   * const learnset = Dex.getLearnset('bulbasaur');
   *
   * @example
   * // Only moves Bulbasaur could learn in Gen 1
   * const gen1Learnset = Dex.getLearnset('bulbasaur', { generation: 1 });
   *
   * @example
   * // Only level-up moves Bulbasaur learns in Sword/Shield
   * const swshLevelUp = Dex.getLearnset('bulbasaur', { method: 'level-up', versionGroup: 'sword-shield' });
   */
  static getLearnset(species: SpeciesId, options?: { generation?: number; game?: GameId; method?: LearnMethod | LearnMethod[]; versionGroup?: VersionGroupName }): Learnset | null {
    const slug = (species as string).toLowerCase();
    const pokemonEntry = pokemon[slug];
    if (!pokemonEntry) return null;
    const resolvedSlug = pokemonEntry.baseForme ? pokemonEntry.baseForme : slug;

    const learnset = learnsets[resolvedSlug];
    if (!learnset) return null;
    if (!options || (options.generation === undefined && options.game === undefined && options.method === undefined && options.versionGroup === undefined)) return learnset;

    const filteredLearnset: Learnset = { speciesId: learnset.speciesId, moves: {} };

    for (const [moveId, records] of Object.entries(learnset.moves)) {
      const filteredRecords = records.filter(record => {
        if (options.generation !== undefined && !Dex._evaluate([record.generation], options.generation)) return false;
        if (options.game !== undefined && !Dex._evaluate(record.games, options.game)) return false;
        if (options.method !== undefined) {
          const methods = Array.isArray(options.method) ? options.method : [options.method];
          if (!methods.some(m => record.method === m)) return false;
        }
        if (options.versionGroup !== undefined && !Dex._evaluate([record.versionGroup], options.versionGroup)) return false;
        return true;
      });

      if (filteredRecords.length > 0) {
        filteredLearnset.moves[moveId as MoveId] = filteredRecords;
      }
    }

    return filteredLearnset;
  }

  /**
   * Get all learnsets, optionally filtered.
   *
   * Record-level filters (`move`, `method`, `generation`, `game`) require at least one
   * matching move record within the learnset — they do not filter out individual records.
   * To get filtered records for a specific species, use {@link Dex.getLearnset} instead.
   *
   * @param filter - Optional {@link LearnsetFilter}. Omit to return all learnsets.
   * @returns Array of matching {@link Learnset}.
   *
   * @example
   * // All species that can learn Surf
   * Dex.getAllLearnsets({ move: 'surf' });
   *
   * @example
   * // All species that learned a move via HM in Gen 1
   * Dex.getAllLearnsets({ method: 'hm', generation: 1 });
   */
  static getAllLearnsets(filter?: LearnsetFilter): Learnset[] {
    return Object.values(learnsets).filter(learnset => {
      if (!filter) return true;

      if (filter.species && !Dex._evaluate([learnset.speciesId], filter.species)) return false;

      if (filter.move || filter.method || filter.generation || filter.game) {
        const hasMatchingRecord = Object.entries(learnset.moves).some(([moveId, records]) => {
          if (filter.move && !Dex._evaluate([moveId as MoveId], filter.move)) return false;
          return records.some(record => {
            if (filter.method     && !Dex._evaluate([record.method], filter.method))         return false;
            if (filter.generation && !Dex._evaluate([record.generation], filter.generation)) return false;
            if (filter.game       && !Dex._evaluate(record.games, filter.game))              return false;
            if (filter.versionGroup && !Dex._evaluate([record.versionGroup], filter.versionGroup))        return false;
            return true;
          });
        });

        if (!hasMatchingRecord) return false;
      }

      return true;
    });
  }

  /* ------------------------------- LOCATIONS -------------------------------- */

  /**
   * Get a single location by its ID.
   *
   * @param id - Location ID slug, e.g. `'pallet-town'`.
   * @returns The matching {@link Location}, or `null` if not found.
   *
   * @example
   * const cerulean = Dex.getLocation('cerulean-city');
   */
  static getLocation(id: LocationId): Location | null {
    return locations[id] ?? null;
  }

  /**
   * Get all locations, optionally filtered.
   *
   * The `species` filter matches any encounter in any area of the location.
   *
   * @param filter - Optional {@link LocationFilter}. Omit to return all locations.
   * @returns Array of matching {@link Location}.
   *
   * @example
   * // All locations in Kanto
   * Dex.getAllLocations({ region: 'Kanto' });
   *
   * @example
   * // Locations where Snorlax can be encountered
   * Dex.getAllLocations({ species: 'snorlax' });
   */
  static getAllLocations(filter?: LocationFilter): Location[] {
    return Object.values(locations).filter(loc => {
      if (!filter) return true;
      if (filter.name    && !Dex._evaluate([loc.name], filter.name))     return false;
      if (filter.region  && !Dex._evaluate([loc.region], filter.region)) return false;
      if (filter.game    && !Dex._evaluate(loc.games, filter.game))      return false;
      if (filter.species) {
        const allSpecies = loc.areas.flatMap(a => a.encounters.map(e => e.species));
        if (!Dex._evaluate(allSpecies, filter.species)) return false;
      }
      return true;
    });
  }

  /* --------------------------------- SPRITES -------------------------------- */

  /**
   * Get all sprites for a specific Pokémon.
   *
   * @param slug - Species slug, e.g. `'bulbasaur'` or `'charizard-mega-x'`.
   * @returns Array of {@link SpriteRef} for that species, or an empty array if not found.
   *
   * @example
   * const sprites = Dex.getSprites('pikachu');
   */
  static getSprites(slug: SpeciesId): SpriteRef[] {
    return sprites[(slug as string).toLowerCase()] ?? [];
  }

  /**
   * Finds a sprite for the given pokemon, following a specific order of precedence.
   * If no variant is specified, returns "default".
   * Presecence order for sources is as follows:
   *    1. showdown-animated
   *    2. default
   *    2. home
   *    3. official-artwork
   * @param slug - Species slug, e.g. `'bulbasaur'` or `'charizard-mega-x'`.
   * @param variant - Optional variant name, e.g. `'shiny'` or `'female'`.
   * @returns URL string for the requested sprite, or `null` if not found.
   *
   * @example
   * const shinyPikachu = Dex.getSpriteUrl('pikachu', 'shiny');
   */
  static getSpriteUrl(slug: SpeciesId, variant?: string): string {
    const availableSprites = Dex.getSprites(slug);
    if (availableSprites.length === 0) return '';

    const variantToFind = variant ?? 'default';

    const sourcePrecedence: SpriteSource[] = ['showdown-animated', 'default', 'home', 'official-artwork'];

    for (const source of sourcePrecedence) {
      const sprite = availableSprites.find(s => s.variant === variantToFind && s.source === source);
      if (sprite) {
        return sprite.spriteUrl;
      }
    }

    // If no sprite matches the requested variant, return the first available sprite for that species
    return availableSprites[0]!.spriteUrl;
  }

  /**
   * Get the URL for a Pokémon's icon sprite, which is a small, simplified image used in various contexts.
   *
   * This method constructs the URL based on a consistent naming convention and file structure.
   * It does not check for the existence of the sprite, so it may return a URL that results in a 404 if the sprite is missing.
   * @param slug - Species slug, e.g. `'bulbasaur'` or `'charizard-mega-x'`.
   * @returns URL string for the icon sprite of the given species, or an empty string if the slug is invalid.
   *
   * @example
   * const bulbasaurIconUrl = Dex.getIconSpriteUrl('bulbasaur');
   */
  static getIconSpriteUrl(slug: SpeciesId): string {
    if (!slug || typeof slug !== 'string' || (slug as string).trim() === '') return '';
    const fixedSlug = (slug as string).toLowerCase().replace(/-/g, '');
    return `https://raw.githubusercontent.com/nationalpokedex/phms/main/sprites/${fixedSlug}.png`;
  }

  /**
   * Get all sprites across all Pokémon, optionally filtered.
   *
   * @param filter - Optional {@link SpriteFilter}. Omit to return all sprites.
   * @returns Flat array of matching {@link SpriteRef}.
   *
   * @example
   * // All official artwork sprites
   * Dex.getAllSprites({ source: 'official-artwork' });
   *
   * @example
   * // All shiny sprites for Eevee
   * Dex.getAllSprites({ slug: 'eevee', variant: 'shiny' });
   */
  static getAllSprites(filter?: SpriteFilter): SpriteRef[] {
    const all = Object.values(sprites).flat();
    if (!filter) return all;
    return all.filter(s => {
      if (filter.slug    && !Dex._evaluate([s.slug as SpeciesId], filter.slug))  return false;
      if (filter.source  && !Dex._evaluate([s.source], filter.source))           return false;
      if (filter.variant && !Dex._evaluate([s.variant], filter.variant))         return false;
      return true;
    });
  }

  /* ------------------------------ ITEM SPRITES ------------------------------ */

  static getItemSprites(id: ItemId): ItemSpriteRef[] {
    return itemSprites[(id as string).toLowerCase()] ?? [];
  }

  static getItemSpriteUrl(id: ItemId): string {
    const refs = Dex.getItemSprites(id);
    return refs[0]?.spriteUrl ?? '';
  }

  /* -------------------------------- POKEDEXES ------------------------------- */

  /**
   * Get a Pokédex by its ID, optionally including DLC dexes.
   *
   * When `includeDLC` is `true`, any DLC dexes associated with the parent dex will be included
   * in the result. If no DLC dexes are found, or if `includeDLC` is `false`, only the parent
   * dex will be returned.
   * @param id - Pokédex ID, e.g. `'national'` or `'galar'`.
   * @param includeDLC - If `true`, also return any DLC dexes associated with the parent dex. Defaults to `false`.
   * @returns The matching {@link Pokedex}, an array of dexes if `includeDLC` is `true` and DLC dexes are found, or `undefined` if no parent dex is found.
   *
   * @example
   * const nationalDex = Dex.getPokedex('national');
   *
   * @example
   * const galarDexWithDLC = Dex.getPokedex('galar', true); // returns Galar, Isle of Armor, and Crown Tundra dexes
   */
  static getPokedex(id: string, includeDLC: boolean = false): Pokedex | Pokedex[] | undefined {
    let dexes = [];
    dexes.push(pokedexes[id.toLowerCase()]);
    if (includeDLC && PARENT_DEXES[id.toLowerCase()]) {
      for (const dlcId of PARENT_DEXES[id.toLowerCase()]!) {
        dexes.push(pokedexes[dlcId]);
      }
    }
    return dexes.length === 1 ? dexes[0] : dexes.filter(d => d !== undefined) as Pokedex[];
  }

  /**
   * Get all Pokédexes, optionally filtered.
   *
   * Filter fields are ANDed together. Within a field, use an array of values for OR semantics.
   * @param filter - Optional {@link PokedexFilter}. Omit to return all Pokédexes.
   * @returns Flat array of matching {@link Pokedex}.
   *
   * @example
   * // All main series Pokédexes in the Sinnoh region
   * Dex.getAllPokedexes({ region: 'Sinnoh', isMainSeries: true });
   *
   * @example
   * // All Pokédexes that include Pikachu
   * Dex.getAllPokedexes({ includes: 'pikachu' });
   */
  static getAllPokedexes(filter?: PokedexFilter): Pokedex[] {
    return Object.values(pokedexes).filter(p => {
      if (!filter) return true;
      if (filter.name       && !Dex._evaluate([p.name], filter.name))             return false;
      if (filter.generation && !Dex._evaluate([p.generation], filter.generation)) return false;
      if (filter.region     && !Dex._evaluate([p.region], filter.region))         return false;
      if (filter.isMainSeries && !p.isMainSeries) return false;
      if (filter.isDLC     && !p.isDLC) return false;
      if (filter.parentPokedex && !Dex._evaluate([p.parentPokedex], filter.parentPokedex)) return false;
      if (filter.versionGroup && !Dex._evaluate([p.versionGroup], filter.versionGroup)) return false;
      if (filter.games && !Dex._evaluate(p.games, filter.games)) return false;
      if (filter.includes && !Dex._evaluate(p.entries.map(e => e.name), filter.includes)) return false;
      return true;
    });
  }

  /* ---------------------------------- GAMES --------------------------------- */

  /**
   * Get a single game by its ID.
   *
   * @param id - Game ID slug, e.g. `'red'` or `'sword'`.
   * @returns The matching {@link Game}, or `null` if not found.
   *
   * @example
   * const pokemonRed = Dex.getGame('red');
   */
  static getGame(id: GameId): Game | null {
    return games[id] ?? null;
  }

  /**
   * Get all games, optionally filtered.
   *
   * @param filter - Optional {@link GameFilter}. Omit to return all games.
   * @returns Array of matching {@link Game}.
   *
   * @example
   * // All games released in Gen 1
   * Dex.getAllGames({ generation: 1 });
   */
  static getAllGames(filter?: GameFilter): Game[] {
    return Object.values(games).filter(g => {
      if (!filter) return true;
      if (filter.name       && !Dex._evaluate([g.name], filter.name))             return false;
      if (filter.generation && !Dex._evaluate([g.generation], filter.generation)) return false;
      if (filter.region     && !Dex._evaluate(g.regions, filter.region))         return false;
      if (filter.versionGroup && !Dex._evaluate([g.versionGroup], filter.versionGroup)) return false;
      return true;
    });
  }

  /**
   * Get all version groups, optionally filtered by game properties.
   *
   * This method extracts unique version group names from the games dataset, applying the same
   * filtering logic as {@link Dex.getAllGames}.
   *
   * @param filter - Optional {@link VersionGroupFilter}. Omit to return all version groups.
   * @returns Array of matching version group names.
   *
   * @example
   * // All version groups in the Sinnoh region
   * Dex.getVersionGroups({ region: 'Sinnoh' });
   */
  static getVersionGroups(filter?: VersionGroupFilter): VersionGroupName[] {
    const allVersionGroups = new Set<string>();
    for (const game of Object.values(games)) {
      if (filter) {
        if (filter.name       && !Dex._evaluate([game.name], filter.name))             continue;
        if (filter.generation && !Dex._evaluate([game.generation], filter.generation)) continue;
        if (filter.region     && !Dex._evaluate(game.regions, filter.region))         continue;
      }
      allVersionGroups.add(game.versionGroup);
    }
    return Array.from(allVersionGroups) as VersionGroupName[];
  }
}
