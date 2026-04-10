import type { Item } from "../types/item";
import type { MoveFilter, PokemonFilter } from "../types/filters";
import type { Move } from "../types/move";
import type { Pokemon } from "../types/pokemon";
import { readFile } from "fs/promises";
import type { EvolutionChain } from "../types/evolution";
import type { Ability } from "../types/ability";
import type { Learnset } from "../types/learnset";
import type { Nature } from "../types/nature";
import type { Generation, PokemonType } from "../types";
import type { SpeciesTag } from "../types/tag";
import type { EggGroup } from "@pkmn/dex";

export class Dex {
  private pokemon: Record<string, Pokemon> = {};
  private moves: Record<string, Move> = {};
  private items: Record<string, Item> = {};
  private evolutionChains: Record<string, EvolutionChain> = {};
  private abilities: Record<string, Ability> = {};
  private learnsets: Record<string, Learnset> = {};
  private natures: Record<string, Nature> = {};

  private constructor(
    pokemon: Record<string, Pokemon>,
    moves: Record<string, Move>,
    items: Record<string, Item>,
    evolutionChains: Record<string, EvolutionChain>,
    abilities: Record<string, Ability>,
    learnsets: Record<string, Learnset>,
    natures: Record<string, Nature>
  ) {
    this.pokemon = pokemon;
    this.moves = moves;
    this.items = items;
    this.evolutionChains = evolutionChains;
    this.abilities = abilities;
    this.learnsets = learnsets;
    this.natures = natures;
  }

  // Static Factory
  static async load(): Promise<Dex> {
    const [pokemonData, movesData, itemsData, evolutionChainsData, abilitiesData, learnsetsData, naturesData] = await Promise.all([
      Dex.loadJson<Record<string, Pokemon>>("pokemon.json"),
      Dex.loadJson<Record<string, Move>>("moves.json"),
      Dex.loadJson<Record<string, Item>>("items.json"),
      Dex.loadJson<Record<string, EvolutionChain>>("evolutions.json"),
      Dex.loadJson<Record<string, Ability>>("abilities.json"),
      Dex.loadJson<Record<string, Learnset>>("learnsets.json"),
      Dex.loadJson<Record<string, Nature>>("natures.json"),
    ]);
    return new Dex(pokemonData, movesData, itemsData, evolutionChainsData, abilitiesData, learnsetsData, naturesData);
  }

  private static async loadJson<T>(filename: string): Promise<T> {
    return JSON.parse(
      await readFile(new URL(`../../data/${filename}`, import.meta.url), 'utf-8')
    ) as T;
  }

  /* ---------------------------- INTERNAL FILTERS ---------------------------- */

  private _hasType(pokemon: Pokemon, type: PokemonType | PokemonType[]): boolean {
    const types = Array.isArray(type) ? type : [type];
    return types.every(t => pokemon.types.includes(t));
  }

  private _hasAnyType(pokemon: Pokemon, types: PokemonType[]): boolean {
    return types.some(t => pokemon.types.includes(t));
  }

  private _hasTag(pokemon: Pokemon, tags: SpeciesTag[]): boolean {
    return tags.every(t => pokemon.tags.includes(t));
  }

  private _hasAnyTag(pokemon: Pokemon, tags: SpeciesTag[]): boolean {
    return tags.some(t => pokemon.tags.includes(t));
  }

  private _isLegendary(pokemon: Pokemon): boolean {
    return this._hasTag(pokemon, ['legendary' as SpeciesTag]);
  }

  private _isMythical(pokemon: Pokemon): boolean {
    return this._hasTag(pokemon, ['mythical' as SpeciesTag]);
  }

  private _isMega(pokemon: Pokemon): boolean {
    return this._hasTag(pokemon, ['mega' as SpeciesTag]);
  }

  private _isParadox(pokemon: Pokemon): boolean {
    return this._hasTag(pokemon, ['paradox' as SpeciesTag]);
  }

  private _isBaby(pokemon: Pokemon): boolean {
    return this._hasTag(pokemon, ['baby' as SpeciesTag]);
  }

  private _inGeneration(pokemon: Pokemon, gen: Generation): boolean {
    return pokemon.generation <= gen;
  }

  private _hasEggGroup(pokemon: Pokemon, eggGroup: string): boolean {
    return pokemon.eggGroups.includes(eggGroup as EggGroup);
  }

  /* ------------------------------- PUBLIC API ------------------------------- */

  getPokemon(name: string): Pokemon | undefined {
    return this.pokemon[name.toLowerCase()];
  }

  getAllPokemon(filter?: PokemonFilter): Pokemon[] {
    return Object.values(this.pokemon).filter(p => {
      if (!filter) return true;
      if (filter.type     && !this._hasType(p, filter.type))       return false;
      if (filter.typeAny  && !this._hasAnyType(p, filter.typeAny)) return false;
      if (filter.eggGroup && !this._hasEggGroup(p, filter.eggGroup)) return false;
      if (filter.generation && !this._inGeneration(p, filter.generation)) return false;
      if (filter.tags     && !this._hasTag(p, filter.tags))        return false;
      if (filter.tagsAny  && !this._hasAnyTag(p, filter.tagsAny)) return false;
      if (filter.isLegendary !== undefined && this._isLegendary(p) !== filter.isLegendary) return false;
      if (filter.isMythical  !== undefined && this._isMythical(p)  !== filter.isMythical)  return false;
      if (filter.isMega      !== undefined && this._isMega(p)      !== filter.isMega)      return false;
      if (filter.isParadox   !== undefined && this._isParadox(p)   !== filter.isParadox)   return false;
      if (filter.isBaby      !== undefined && this._isBaby(p)      !== filter.isBaby)      return false;
      return true;
    });
  }

  getMove(id: string): Move | null {
    return this.moves[id] ?? null;
  }

  getAllMoves(filter?: MoveFilter): Move[] {
    return Object.values(this.moves).filter(m => {
      if (!filter) return true;
      if (filter.type     && m.type !== filter.type)         return false;
      if (filter.category && m.category !== filter.category) return false;
      if (filter.minPower && (m.power ?? 0) < filter.minPower) return false;
      if (filter.maxPower && (m.power ?? 0) > filter.maxPower) return false;
      if (filter.priority !== undefined && m.priority !== filter.priority) return false;
      if (filter.target   && m.target !== filter.target)     return false;
      if (filter.generation && m.generation > filter.generation) return false;
      if (filter.tags     && !filter.tags.every(t => m.tags.includes(t))) return false;
      return true;
    });
  }
}
