import { readFile } from "fs/promises";
import type { Ability, AbilityFilter, EvolutionChain, Item, ItemFilter, Learnset, Move, MoveFilter, Nature, NatureFilter, Pokemon, PokemonFilter, SpeciesTag, Type, TypeFilter } from "@types";
import { slugify } from "@utils/slugify";

export class Dex {
  private pokemon: Record<string, Pokemon> = {};
  private moves: Record<string, Move> = {};
  private items: Record<string, Item> = {};
  private evolutionChains: Record<string, EvolutionChain> = {};
  private abilities: Record<string, Ability> = {};
  private learnsets: Record<string, Learnset> = {};
  private natures: Record<string, Nature> = {};
  private types: Record<string, Type> = {};

  private constructor(
    pokemon: Record<string, Pokemon>,
    moves: Record<string, Move>,
    items: Record<string, Item>,
    evolutionChains: Record<string, EvolutionChain>,
    abilities: Record<string, Ability>,
    learnsets: Record<string, Learnset>,
    natures: Record<string, Nature>,
    types: Record<string, Type>
  ) {
    this.pokemon = pokemon;
    this.moves = moves;
    this.items = items;
    this.evolutionChains = evolutionChains;
    this.abilities = abilities;
    this.learnsets = learnsets;
    this.natures = natures;
    this.types = types;
  }

  // Static Factory
  static async load(): Promise<Dex> {
    const [pokemonData, movesData, itemsData, evolutionChainsData, abilitiesData, learnsetsData, naturesData, typesData] = await Promise.all([
      Dex.loadJson<Record<string, Pokemon>>("pokemon.json"),
      Dex.loadJson<Record<string, Move>>("moves.json"),
      Dex.loadJson<Record<string, Item>>("items.json"),
      Dex.loadJson<Record<string, EvolutionChain>>("evolutions.json"),
      Dex.loadJson<Record<string, Ability>>("abilities.json"),
      Dex.loadJson<Record<string, Learnset>>("learnsets.json"),
      Dex.loadJson<Record<string, Nature>>("natures.json"),
      Dex.loadJson<Record<string, Type>>("types.json")
    ]);
    return new Dex(pokemonData, movesData, itemsData, evolutionChainsData, abilitiesData, learnsetsData, naturesData, typesData);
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

  /* ------------------------------- PUBLIC API ------------------------------- */

  /* --------------------------------- POKEMON -------------------------------- */
  getPokemon(name: string): Pokemon | undefined {
    return this.pokemon[name.toLowerCase()];
  }

  getAllPokemon(filter?: PokemonFilter): Pokemon[] {
    return Object.values(this.pokemon).filter(p => {
      if (!filter) return true;
      if (filter.name           && !this._hasAny([p.name, slugify(p.name)], Array.isArray(filter.name) ? filter.name : [filter.name])) return false;
      if (filter.baseSpecies   && !this._hasAny([p.baseForme ?? p.name, slugify(p.baseForme ?? p.name)], Array.isArray(filter.baseSpecies) ? filter.baseSpecies : [filter.baseSpecies])) return false;
      if (filter.type           && !this._hasAll(p.types, Array.isArray(filter.type) ? filter.type : [filter.type])) return false;
      if (filter.typeAny        && !this._hasAny(p.types, Array.isArray(filter.typeAny) ? filter.typeAny : [filter.typeAny])) return false;
      if (filter.eggGroup       && !p.eggGroups.includes(filter.eggGroup)) return false;
      if (filter.eggGroupAny    && !this._hasAny(p.eggGroups, Array.isArray(filter.eggGroupAny) ? filter.eggGroupAny : [filter.eggGroupAny])) return false;
      if (filter.generation     && !this._inGen(p.generation, filter.generation)) return false;
      if (filter.generationAny  && !this._hasAny([p.generation], Array.isArray(filter.generationAny) ? filter.generationAny : [filter.generationAny])) return false;
      if (filter.tags           && !this._hasAll(p.tags, filter.tags)) return false;
      if (filter.tagsAny        && !this._hasAny(p.tags, filter.tagsAny)) return false;
      if (filter.isLegendary !== undefined    && this._hasAll(p.tags, ['legendary'] as SpeciesTag[]) !== filter.isLegendary) return false;
      if (filter.isMega !== undefined         && this._hasAll(p.tags, ['mega'] as SpeciesTag[]) !== filter.isMega) return false;
      if (filter.isParadox !== undefined      && this._hasAll(p.tags, ['paradox'] as SpeciesTag[]) !== filter.isParadox) return false;
      if (filter.isMythical !== undefined     && this._hasAll(p.tags, ['mythical'] as SpeciesTag[]) !== filter.isMythical) return false;
      if (filter.isBaby !== undefined         && this._hasAll(p.tags, ['baby'] as SpeciesTag[]) !== filter.isBaby) return false;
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
      if (filter.name           && !this._hasAny([m.name, slugify(m.name)], Array.isArray(filter.name) ? filter.name : [filter.name])) return false;
      if (filter.type           && !this._is(m.type, filter.type)) return false;
      if (filter.typeAny        && !this._hasAny([m.type], Array.isArray(filter.typeAny) ? filter.typeAny : [filter.typeAny])) return false;
      if (filter.category       && !this._is(m.category, filter.category)) return false;
      if (filter.categoryAny    && !this._hasAny([m.category], Array.isArray(filter.categoryAny) ? filter.categoryAny : [filter.categoryAny])) return false;
      if (filter.tags           && !this._hasAll(m.tags, filter.tags)) return false;
      if (filter.tagsAny        && !this._hasAny(m.tags, filter.tagsAny)) return false;
      if (filter.target         && !this._is(m.target, filter.target)) return false;
      if (filter.targetAny      && !this._hasAny([m.target], Array.isArray(filter.targetAny) ? filter.targetAny : [filter.targetAny])) return false;
      if (filter.minPower       && !this._inRange(m.power ?? 0, filter.minPower, undefined)) return false;
      if (filter.maxPower       && !this._inRange(m.power ?? 0, undefined, filter.maxPower)) return false;
      if (filter.priority !== undefined && !this._is(m.priority, filter.priority)) return false;
      if (filter.priorityMin !== undefined || filter.priorityMax !== undefined) {
        if (!this._inRange(m.priority, filter.priorityMin, filter.priorityMax))   return false;
      }
      if (filter.generation     && !this._inGen(m.generation, filter.generation)) return false;
      if (filter.generationAny  && !this._hasAny([m.generation], Array.isArray(filter.generationAny) ? filter.generationAny : [filter.generationAny])) return false;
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
      if (filter.name           && !this._hasAny([i.name, slugify(i.name)], Array.isArray(filter.name) ? filter.name : [filter.name])) return false;
      if (filter.category       && !this._is(i.category, filter.category)) return false;
      if (filter.categoryAny    && !this._hasAny([i.category], Array.isArray(filter.categoryAny) ? filter.categoryAny : [filter.categoryAny])) return false;
      if (filter.tags           && !this._hasAll(i.tags, filter.tags)) return false;
      if (filter.tagsAny        && !this._hasAny(i.tags, filter.tagsAny)) return false;
      if (filter.generation     && !this._inGen(i.generation, filter.generation)) return false;
      if (filter.generationAny  && !this._hasAny([i.generation], Array.isArray(filter.generationAny) ? filter.generationAny : [filter.generationAny])) return false;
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
      if (filter.name           && !this._hasAny([a.name, slugify(a.name)], Array.isArray(filter.name) ? filter.name : [filter.name])) return false;
      if (filter.tags           && !this._hasAll(a.tags, filter.tags)) return false;
      if (filter.tagsAny        && !this._hasAny(a.tags, filter.tagsAny)) return false;
      if (filter.generation     && !this._inGen(a.generation, filter.generation)) return false;
      if (filter.generationAny  && !this._hasAny([a.generation], Array.isArray(filter.generationAny) ? filter.generationAny : [filter.generationAny])) return false;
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
      if (filter.name           && !this._hasAny([n.name, slugify(n.name)], Array.isArray(filter.name) ? filter.name : [filter.name])) return false;
      if (filter.increased       && !this._is(n.increased, filter.increased)) return false;
      if (filter.increasedAny    && !this._hasAny([n.increased], Array.isArray(filter.increasedAny) ? filter.increasedAny : [filter.increasedAny])) return false;
      if (filter.decreased       && !this._is(n.decreased, filter.decreased)) return false;
      if (filter.decreasedAny    && !this._hasAny([n.decreased], Array.isArray(filter.decreasedAny) ? filter.decreasedAny : [filter.decreasedAny])) return false;
      if (filter.neutral !== undefined && this._is(n.increased, null) !== filter.neutral) return false;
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
      if (filter.type           && !this._is(t.name, filter.type)) return false;
      if (filter.typeAny        && !this._hasAny([t.name], Array.isArray(filter.typeAny) ? filter.typeAny : [filter.typeAny])) return false;
      if (filter.generation     && !this._inGen(t.generation, filter.generation)) return false;
      if (filter.generationAny  && !this._hasAny([t.generation], Array.isArray(filter.generationAny) ? filter.generationAny : [filter.generationAny])) return false;
      if (filter.weaknesses     && !this._hasAll(t.weaknesses, filter.weaknesses)) return false;
      if (filter.resistances    && !this._hasAll(t.resistances, filter.resistances)) return false;
      if (filter.immunities     && !this._hasAll(t.immunities, filter.immunities)) return false;
      return true;
    });
  }
}
