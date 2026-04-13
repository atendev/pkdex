import { readFile } from "fs/promises";
import type { Ability, AbilityFilter, EvolutionChain, EvolutionChainFilter, FilterField, FilterValue, Generation, Item, ItemFilter, LearnRecord, Learnset, LearnsetFilter, Location, LocationFilter, LocationId, Move, MoveFilter, MoveId, Nature, NatureFilter, NotWrapper, Pokemon, PokemonFilter, SpeciesId, SpeciesTag, SpriteFilter, SpriteRef, Type, TypeFilter } from "../types/index.js";

/**
 * Main Pokédex interface. Loads and queries all bundled game data.
 *
 * Use the static {@link Dex.load} factory to create an instance — the constructor is private.
 *
 * @example
 * const dex = await Dex.load();
 * const bulbasaur = dex.getPokemon('bulbasaur');
 * const fireMoves = dex.getAllMoves({ type: 'Fire' });
 * const gen1Locations = dex.getAllLocations({ generation: 1 });
 * const charmanderLearnset = dex.getLearnset('charmander');
 */
export class Dex {
  private pokemon: Record<string, Pokemon> = {};
  private moves: Record<string, Move> = {};
  private items: Record<string, Item> = {};
  private evolutionChains: Record<string, EvolutionChain> = {};
  private abilities: Record<string, Ability> = {};
  private learnsets: Record<string, Learnset> = {};
  private natures: Record<string, Nature> = {};
  private types: Record<string, Type> = {};
  private locations: Record<string, Location> = {};
  private sprites: Record<string, SpriteRef[]> = {};

  private constructor(
    pokemon: Record<string, Pokemon>,
    moves: Record<string, Move>,
    items: Record<string, Item>,
    evolutionChains: Record<string, EvolutionChain>,
    abilities: Record<string, Ability>,
    learnsets: Record<string, Learnset>,
    natures: Record<string, Nature>,
    types: Record<string, Type>,
    locations: Record<string, Location>,
    sprites: Record<string, SpriteRef[]>
  ) {
    this.pokemon = pokemon;
    this.moves = moves;
    this.items = items;
    this.evolutionChains = evolutionChains;
    this.abilities = abilities;
    this.learnsets = learnsets;
    this.natures = natures;
    this.types = types;
    this.locations = locations;
    this.sprites = sprites;
  }

  /**
   * Load all Pokédex data from the bundled JSON files and return an initialized `Dex` instance.
   *
   * All data files are fetched in parallel. This is the only way to create a `Dex` instance.
   *
   * @returns A fully initialized `Dex` instance.
   * @throws {Error} If any data file cannot be read or parsed.
   *
   * @example
   * const dex = await Dex.load();
   */
  static async load(): Promise<Dex> {
    const [pokemonData, movesData, itemsData, evolutionChainsData, abilitiesData, learnsetsData, naturesData, typesData, locationsData, spritesData] = await Promise.all([
      Dex.loadJson<Record<string, Pokemon>>("pokemon.json"),
      Dex.loadJson<Record<string, Move>>("moves.json"),
      Dex.loadJson<Record<string, Item>>("items.json"),
      Dex.loadJson<Record<string, EvolutionChain>>("evolutions.json"),
      Dex.loadJson<Record<string, Ability>>("abilities.json"),
      Dex.loadJson<Record<string, Learnset>>("learnsets.json"),
      Dex.loadJson<Record<string, Nature>>("natures.json"),
      Dex.loadJson<Record<string, Type>>("types.json"),
      Dex.loadJson<Record<string, Location>>("locations.json"),
      Dex.loadJson<Record<string, SpriteRef[]>>("sprites.json"),
    ]);
    return new Dex(pokemonData, movesData, itemsData, evolutionChainsData, abilitiesData, learnsetsData, naturesData, typesData, locationsData, spritesData);
  }

  /**
   * Read and parse a JSON data file bundled with the package.
   *
   * @param filename - Filename relative to the `data/` directory (e.g. `"pokemon.json"`).
   * @returns Parsed JSON cast to `T`.
   * @internal
   */
  private static async loadJson<T>(filename: string): Promise<T> {
    return JSON.parse(
      await readFile(new URL(`../../data/${filename}`, import.meta.url), 'utf-8')
    ) as T;
  }

  /* ------------------------- GENERIC FILTER HELPERS ------------------------- */

  /**
   * Normalize a value for case-insensitive comparison.
   * Strings are lowercased; all other values pass through unchanged.
   *
   * @internal
   */
  private _normalize(value: unknown): unknown {
    return typeof value === 'string' ? value.toLowerCase() : value;
  }

  /**
   * Return `true` if `field` equals `value` (case-insensitive for strings).
   *
   * @internal
   */
  private _is<T>(field: T, value: T): boolean {
    return this._normalize(field) === this._normalize(value);
  }

  /**
   * Return `true` if `field` contains **all** of `values` (AND match, case-insensitive).
   *
   * @internal
   */
  private _hasAll<T>(field: T[], values: T[]): boolean {
    const normalizedField = field.map(v => this._normalize(v));
    return values.every(v => normalizedField.includes(this._normalize(v)));
  }

  /**
   * Return `true` if `field` contains **any** of `values` (OR match, case-insensitive).
   *
   * @internal
   */
  private _hasAny<T>(field: T[], values: T[]): boolean {
    const normalizedField = field.map(v => this._normalize(v));
    return values.some(v => normalizedField.includes(this._normalize(v)));
  }

  /**
   * Return `true` if `field` falls within the inclusive `[min, max]` range.
   * Omit either bound to leave it unconstrained.
   *
   * @internal
   */
  private _inRange(field: number, min?: number, max?: number): boolean {
    if (min !== undefined && field < min) return false;
    if (max !== undefined && field > max) return false;
    return true;
  }

  /**
   * Return `true` if `gen` is less than or equal to `limit` (inclusive generation check).
   *
   * @internal
   */
  private _inGen(gen: number, limit: number): boolean {
    return gen <= limit;
  }

  /**
   * Return `true` if `value` is a negation filter — either a `{ not: T }` wrapper
   * or a string prefixed with `'!'`.
   *
   * @internal
   */
  private _isExcluded<T>(value: FilterValue<T>): boolean {
    if (typeof value === 'object' && value !== null && 'not' in value) return true;
    if (typeof value === 'string' && value.startsWith('!')) return true;
    return false;
  }

  /**
   * Unwrap a {@link FilterValue} to its inner value, stripping any negation wrapper.
   *
   * @internal
   */
  private _unwrap<T>(value: FilterValue<T>): T {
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
  private _evaluate<T>(field: T[], filter: FilterField<T>): boolean {
    const options = Array.isArray(filter) ? filter : [filter];

    return options.every(option => {
      const exclude = this._isExcluded(option);
      const actual = this._unwrap(option);
      const values = Array.isArray(actual) ? actual : [actual];
      const matches = values.every(v =>
        (field as unknown[]).some(f => this._normalize(f) === this._normalize(v))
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
   * const pika = dex.getPokemon('pikachu');
   */
  getPokemon(name: string): Pokemon | undefined {
    return this.pokemon[name.toLowerCase()];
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
   * dex.getAllPokemon({ type: 'Fire', generation: 1 });
   *
   * @example
   * // Dual Fire/Flying types
   * dex.getAllPokemon({ type: [['Fire', 'Flying']] });
   *
   * @example
   * // Exclude legendaries
   * dex.getAllPokemon({ isLegendary: false });
   */
  getAllPokemon(filter?: PokemonFilter): Pokemon[] {
    return Object.values(this.pokemon).filter(p => {
      if (!filter) return true;

      if (filter.name           && !this._evaluate([p.name], filter.name)) return false;
      if (filter.baseSpecies    && !this._evaluate([p.baseForme], filter.baseSpecies)) return false;
      if (filter.type           && !this._evaluate(p.types, filter.type)) return false;
      if (filter.eggGroup       && !this._evaluate(p.eggGroups, filter.eggGroup)) return false;
      if (filter.generation     && !this._evaluate([p.generation], filter.generation)) return false;
      if (filter.tags           && !this._evaluate(p.tags, filter.tags)) return false;

      if (filter.isLegendary !== undefined    && this._hasAll(p.tags, ['legendary'] as SpeciesTag[]) !== filter.isLegendary) return false;
      if (filter.isMega !== undefined         && this._hasAll(p.tags, ['mega'] as SpeciesTag[]) !== filter.isMega) return false;
      if (filter.isParadox !== undefined      && this._hasAll(p.tags, ['paradox'] as SpeciesTag[]) !== filter.isParadox) return false;
      if (filter.isMythical !== undefined     && this._hasAll(p.tags, ['mythical'] as SpeciesTag[]) !== filter.isMythical) return false;
      if (filter.isBaby !== undefined         && this._hasAll(p.tags, ['baby'] as SpeciesTag[]) !== filter.isBaby) return false;
      if (filter.isCosmetic !== undefined     && this._hasAll(p.tags, ['cosmetic'] as SpeciesTag[]) !== filter.isCosmetic) return false;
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
   * const tackle = dex.getMove('tackle');
   */
  getMove(id: string): Move | null {
    return this.moves[id] ?? null;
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
   * dex.getAllMoves({ type: 'Fire', category: 'Special', minPower: 90 });
   *
   * @example
   * // Priority moves (priority > 0)
   * dex.getAllMoves({ priorityMin: 1 });
   */
  getAllMoves(filter?: MoveFilter): Move[] {
    return Object.values(this.moves).filter(m => {
      if (!filter) return true;

      if (filter.name           && !this._evaluate([m.name], filter.name)) return false;
      if (filter.type           && !this._evaluate([m.type], filter.type)) return false;
      if (filter.category       && !this._evaluate([m.category], filter.category)) return false;
      if (filter.tags           && !this._evaluate(m.tags, filter.tags)) return false;
      if (filter.generation     && !this._evaluate([m.generation], filter.generation)) return false;
      if (filter.target         && !this._evaluate([m.target], filter.target)) return false;

      if (filter.minPower       && !this._inRange(m.power ?? 0, filter.minPower, undefined)) return false;
      if (filter.maxPower       && !this._inRange(m.power ?? 0, undefined, filter.maxPower)) return false;
      if (filter.priority !== undefined && !this._is(m.priority, filter.priority)) return false;
      if (filter.priorityMin !== undefined || filter.priorityMax !== undefined) {
        if (!this._inRange(m.priority, filter.priorityMin, filter.priorityMax))   return false;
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
   * const choiceScarf = dex.getItem('choice-scarf');
   */
  getItem(id: string): Item | null {
    return this.items[id] ?? null;
  }

  /**
   * Get all items, optionally filtered.
   *
   * @param filter - Optional {@link ItemFilter}. Omit to return all items.
   * @returns Array of matching {@link Item}.
   *
   * @example
   * // All berries introduced in Gen 2
   * dex.getAllItems({ category: 'Berries', generation: 2 });
   */
  getAllItems(filter?: ItemFilter): Item[] {
    return Object.values(this.items).filter(i => {
      if (!filter) return true;
      if (filter.name           && !this._evaluate([i.name], filter.name)) return false;
      if (filter.category       && !this._evaluate([i.category], filter.category)) return false;
      if (filter.tags           && !this._evaluate(i.tags, filter.tags)) return false;
      if (filter.generation     && !this._evaluate([i.generation], filter.generation)) return false;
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
   * const intimidate = dex.getAbility('intimidate');
   */
  getAbility(id: string): Ability | null {
    return this.abilities[id] ?? null;
  }

  /**
   * Get all abilities, optionally filtered.
   *
   * @param filter - Optional {@link AbilityFilter}. Omit to return all abilities.
   * @returns Array of matching {@link Ability}.
   *
   * @example
   * // All abilities added in Gen 3
   * dex.getAllAbilities({ generation: 3 });
   */
  getAllAbilities(filter?: AbilityFilter): Ability[] {
    return Object.values(this.abilities).filter(a => {
      if (!filter) return true;
      if (filter.name           && !this._evaluate([a.name], filter.name)) return false;
      if (filter.tags           && !this._evaluate(a.tags, filter.tags)) return false;
      if (filter.generation     && !this._evaluate([a.generation], filter.generation)) return false;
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
   * const modest = dex.getNature('modest');
   */
  getNature(id: string): Nature | null {
    return this.natures[id] ?? null;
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
   * dex.getAllNatures({ increased: 'speed' });
   *
   * @example
   * // Only neutral natures (no stat change)
   * dex.getAllNatures({ neutral: true });
   */
  getAllNatures(filter?: NatureFilter): Nature[] {
    return Object.values(this.natures).filter(n => {
      if (!filter) return true;
      if (filter.name           && !this._evaluate([n.name], filter.name)) return false;
      if (filter.increased       && !this._evaluate([n.increased], filter.increased)) return false;
      if (filter.decreased       && !this._evaluate([n.decreased], filter.decreased)) return false;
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
   * const dragon = dex.getType('dragon');
   */
  getType(id: string): Type | null {
    return this.types[id] ?? null;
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
   * dex.getAllTypes({ weaknesses: 'Fire' });
   *
   * @example
   * // Types immune to Ground
   * dex.getAllTypes({ immunities: 'Ground' });
   */
  getAllTypes(filter?: TypeFilter): Type[] {
    return Object.values(this.types).filter(t => {
      if (!filter) return true;
      if (filter.type           && !this._evaluate([t.name], filter.type)) return false;
      if (filter.generation     && !this._evaluate([t.generation], filter.generation)) return false;
      if (filter.weaknesses     && !this._evaluate(t.weaknesses, filter.weaknesses)) return false;
      if (filter.resistances    && !this._evaluate(t.resistances, filter.resistances)) return false;
      if (filter.immunities     && !this._evaluate(t.immunities, filter.immunities)) return false;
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
   * const chain = dex.getEvolution('charmeleon'); // returns the Charmander chain
   */
  getEvolution(name: SpeciesId): EvolutionChain | null {
    if (!this.evolutionChains) return null;
    return Object.values(this.evolutionChains).find(chain => chain.allSpecies.some(s => s === name)) ?? null;
  }

  /**
   * Get all evolution chains, optionally filtered.
   *
   * @param filter - Optional {@link EvolutionChainFilter}. Omit to return all chains.
   * @returns Array of matching {@link EvolutionChain}.
   *
   * @example
   * // Chains that include Eevee or any of its evolutions
   * dex.getAllEvolutions({ species: 'eevee' });
   */
  getAllEvolutions(filter?: EvolutionChainFilter): EvolutionChain[] {
    return Object.values(this.evolutionChains).filter(chain => {
      if (!filter) return true;

      if (filter.species        && !this._evaluate(chain.allSpecies, filter.species)) return false;
      if (filter.babyTriggerItem && !this._evaluate([chain.babyTriggerItem], filter.babyTriggerItem)) return false;
      return true;
    });
  }

  /* -------------------------------- LEARNSETS ------------------------------- */

  /**
   * Get the learnset for a species, optionally scoped to a specific generation.
   *
   * For alternate formes, the lookup automatically falls back to the base forme's learnset.
   * When `generation` is provided, only move records from that generation are included.
   *
   * @param species - Species slug, e.g. `'pikachu'` or `'charizard-mega-x'`.
   * @param generation - If provided, filters move records to only this generation.
   * @returns The {@link Learnset} for the species, or `null` if the species is unknown.
   *
   * @example
   * // Full learnset for Bulbasaur
   * const learnset = dex.getLearnset('bulbasaur');
   *
   * @example
   * // Only moves Bulbasaur could learn in Gen 1
   * const gen1Learnset = dex.getLearnset('bulbasaur', 1);
   */
  getLearnset(species: SpeciesId, generation?: Generation): Learnset | null {
    const slug = (species as string).toLowerCase();
    const pokemonEntry = this.pokemon[slug];
    if (!pokemonEntry) return null; // Species not found in dex
    const resolvedSlug = pokemonEntry.baseForme ? pokemonEntry.baseForme : slug; // Use base forme for learnset lookup if available


    const learnset = this.learnsets[resolvedSlug];
    if (!learnset) return null;
    if (generation === undefined) return learnset;

    let filteredLearnset: Learnset = { speciesId: learnset.speciesId, moves: {} };

    for (const [moveId, records] of Object.entries(learnset.moves)) {
      for (const record of records) {
        if (record.generation === generation) {
          if (!filteredLearnset.moves[moveId as MoveId]) {
            filteredLearnset.moves[moveId as MoveId] = [];
          }

          filteredLearnset.moves[moveId as MoveId]!.push(record);
        }
      }
    }

    return filteredLearnset;
  }

  /* ------------------------------- LOCATIONS -------------------------------- */

  /**
   * Get a single location by its ID.
   *
   * @param id - Location ID slug, e.g. `'pallet-town'`.
   * @returns The matching {@link Location}, or `null` if not found.
   *
   * @example
   * const cerulean = dex.getLocation('cerulean-city');
   */
  getLocation(id: LocationId): Location | null {
    return this.locations[id] ?? null;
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
   * dex.getAllLocations({ region: 'Kanto' });
   *
   * @example
   * // Locations where Snorlax can be encountered
   * dex.getAllLocations({ species: 'snorlax' });
   */
  getAllLocations(filter?: LocationFilter): Location[] {
    return Object.values(this.locations).filter(loc => {
      if (!filter) return true;
      if (filter.name    && !this._evaluate([loc.name], filter.name))     return false;
      if (filter.region  && !this._evaluate([loc.region], filter.region)) return false;
      if (filter.game    && !this._evaluate(loc.games, filter.game))      return false;
      if (filter.species) {
        const allSpecies = loc.areas.flatMap(a => a.encounters.map(e => e.species));
        if (!this._evaluate(allSpecies, filter.species)) return false;
      }
      return true;
    });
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
   * dex.getAllLearnsets({ move: 'surf' });
   *
   * @example
   * // All species that learned a move via HM in Gen 1
   * dex.getAllLearnsets({ method: 'hm', generation: 1 });
   */
  getAllLearnsets(filter?: LearnsetFilter): Learnset[] {
    return Object.values(this.learnsets).filter(learnset => {
      if (!filter) return true;

      // species filters on the learnset itself
      if (filter.species && !this._evaluate([learnset.speciesId], filter.species)) return false;

      // record-level filters — learnset must have at least one matching record
      if (filter.move || filter.method || filter.generation || filter.game) {
        const hasMatchingRecord = Object.entries(learnset.moves).some(([moveId, records]) => {
          if (filter.move && !this._evaluate([moveId as MoveId], filter.move)) return false;
          return records.some(record => {
            if (filter.method     && !this._evaluate([record.method], filter.method))         return false;
            if (filter.generation && !this._evaluate([record.generation], filter.generation)) return false;
            if (filter.game       && !this._evaluate(record.games, filter.game))              return false;
            return true;
          });
        });

        if (!hasMatchingRecord) return false;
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
   * const sprites = dex.getSprites('pikachu');
   */
  getSprites(slug: SpeciesId): SpriteRef[] {
    return this.sprites[(slug as string).toLowerCase()] ?? [];
  }

  /**
   * Get all sprites across all Pokémon, optionally filtered.
   *
   * @param filter - Optional {@link SpriteFilter}. Omit to return all sprites.
   * @returns Flat array of matching {@link SpriteRef}.
   *
   * @example
   * // All official artwork sprites
   * dex.getAllSprites({ source: 'official-artwork' });
   *
   * @example
   * // All shiny sprites for Eevee
   * dex.getAllSprites({ slug: 'eevee', variant: 'shiny' });
   */
  getAllSprites(filter?: SpriteFilter): SpriteRef[] {
    const all = Object.values(this.sprites).flat();
    if (!filter) return all;
    return all.filter(s => {
      if (filter.slug    && !this._evaluate([s.slug as SpeciesId], filter.slug))       return false;
      if (filter.source  && !this._evaluate([s.source], filter.source))                return false;
      if (filter.variant && !this._evaluate([s.variant], filter.variant))              return false;
      return true;
    });
  }
}
