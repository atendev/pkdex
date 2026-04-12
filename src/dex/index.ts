import { readFile } from "fs/promises";
import type { Ability, AbilityFilter, EvolutionChain, EvolutionChainFilter, FilterField, FilterValue, Generation, Item, ItemFilter, LearnRecord, Learnset, LearnsetFilter, Location, LocationFilter, LocationId, Move, MoveFilter, MoveId, Nature, NatureFilter, NotWrapper, Pokemon, PokemonFilter, SpeciesId, SpeciesTag, Type, TypeFilter } from "../types/index.js";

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

  private constructor(
    pokemon: Record<string, Pokemon>,
    moves: Record<string, Move>,
    items: Record<string, Item>,
    evolutionChains: Record<string, EvolutionChain>,
    abilities: Record<string, Ability>,
    learnsets: Record<string, Learnset>,
    natures: Record<string, Nature>,
    types: Record<string, Type>,
    locations: Record<string, Location>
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
  }

  // Static Factory
  static async load(): Promise<Dex> {
    const [pokemonData, movesData, itemsData, evolutionChainsData, abilitiesData, learnsetsData, naturesData, typesData, locationsData] = await Promise.all([
      Dex.loadJson<Record<string, Pokemon>>("pokemon.json"),
      Dex.loadJson<Record<string, Move>>("moves.json"),
      Dex.loadJson<Record<string, Item>>("items.json"),
      Dex.loadJson<Record<string, EvolutionChain>>("evolutions.json"),
      Dex.loadJson<Record<string, Ability>>("abilities.json"),
      Dex.loadJson<Record<string, Learnset>>("learnsets.json"),
      Dex.loadJson<Record<string, Nature>>("natures.json"),
      Dex.loadJson<Record<string, Type>>("types.json"),
      Dex.loadJson<Record<string, Location>>("locations.json")
    ]);
    return new Dex(pokemonData, movesData, itemsData, evolutionChainsData, abilitiesData, learnsetsData, naturesData, typesData, locationsData);
  }

  private static async loadJson<T>(filename: string): Promise<T> {
    return JSON.parse(
      await readFile(new URL(`../../data/${filename}`, import.meta.url), 'utf-8')
    ) as T;
  }

  /* ------------------------- GENERIC FILTER HELPERS ------------------------- */
  private _normalize(value: unknown): unknown {
    return typeof value === 'string' ? value.toLowerCase() : value;
  }

  // Exact values
  private _is<T>(field: T, value: T): boolean {
    return this._normalize(field) === this._normalize(value);
  }

  // Multiple values (AND)
  private _hasAll<T>(field: T[], values: T[]): boolean {
    const normalizedField = field.map(v => this._normalize(v));
    return values.every(v => normalizedField.includes(this._normalize(v)));
  }

  // Multiple values (OR)
  private _hasAny<T>(field: T[], values: T[]): boolean {
    const normalizedField = field.map(v => this._normalize(v));
    return values.some(v => normalizedField.includes(this._normalize(v)));
  }

  // Range checks
  private _inRange(field: number, min?: number, max?: number): boolean {
    if (min !== undefined && field < min) return false;
    if (max !== undefined && field > max) return false;
    return true;
  }

  // Generation check (inclusive)
  private _inGen(gen: number, limit: number): boolean {
    return gen <= limit;
  }

  private _isExcluded<T>(value: FilterValue<T>): boolean {
    if (typeof value === 'object' && value !== null && 'not' in value) return true;
    if (typeof value === 'string' && value.startsWith('!')) return true;
    return false;
  }

  private _unwrap<T>(value: FilterValue<T>): T {
    if (typeof value === 'object' && value !== null && 'not' in value) {
      return (value as NotWrapper<T>).not;
    }
    if (typeof value === 'string' && value.startsWith('!')) {
      return value.slice(1) as T;
    }
    return value as T;
  }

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
  getPokemon(name: string): Pokemon | undefined {
    return this.pokemon[name.toLowerCase()];
  }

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

  getMove(id: string): Move | null {
    return this.moves[id] ?? null;
  }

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

  getItem(id: string): Item | null {
    return this.items[id] ?? null;
  }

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

  getAbility(id: string): Ability | null {
    return this.abilities[id] ?? null;
  }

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

  getNature(id: string): Nature | null {
    return this.natures[id] ?? null;
  }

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

  getType(id: string): Type | null {
    return this.types[id] ?? null;
  }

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

  // Finds the evolution chain that contains the given species name, or returns null if not found
  getEvolution(name: SpeciesId): EvolutionChain | null {
    if (!this.evolutionChains) return null;
    return Object.values(this.evolutionChains).find(chain => chain.allSpecies.some(s => s === name)) ?? null;
  }

  getAllEvolutions(filter?: EvolutionChainFilter): EvolutionChain[] {
    return Object.values(this.evolutionChains).filter(chain => {
      if (!filter) return true;

      if (filter.species        && !this._evaluate(chain.allSpecies, filter.species)) return false;
      if (filter.babyTriggerItem && !this._evaluate([chain.babyTriggerItem], filter.babyTriggerItem)) return false;
      return true;
    });
  }

  /* -------------------------------- LEARNSETS ------------------------------- */

  // Returns a full learnset for a species, optionally filtered by generation (to only include moves learnable in that specific gen)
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

  getLocation(id: LocationId): Location | null {
    return this.locations[id] ?? null;
  }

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
}
