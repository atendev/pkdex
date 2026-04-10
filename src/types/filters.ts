import type { EggGroup, Generation, MoveCategory, MoveTarget, PokemonType, SpeciesId, StatKey } from ".";
import type { AbilityTag, ItemTag, MoveTag, SpeciesTag } from "./tag";
import type { ItemCategory } from "./item";



export interface PokemonFilter {
  name?: string | string[];
  baseSpecies?: string | string[];
  type?: PokemonType | PokemonType[];
  typeAny?: PokemonType[];
  eggGroup?: EggGroup;
  eggGroupAny?: EggGroup[];
  generation?: Generation;
  generationAny?: Generation[];
  tags?: SpeciesTag[];
  tagsAny?: SpeciesTag[];
  isLegendary?: boolean;
  isMega?: boolean;
  isParadox?: boolean;
  isMythical?: boolean;
  isBaby?: boolean;
}

export interface MoveFilter {
  name?: string | string[];
  type?: PokemonType;
  typeAny?: PokemonType[];
  category?: MoveCategory;
  categoryAny?: MoveCategory[];
  tags?: MoveTag[];
  tagsAny?: MoveTag[];
  minPower?: number;
  maxPower?: number;
  priority?: number;
  priorityMin?: number;
  priorityMax?: number;
  target?: MoveTarget;
  targetAny?: MoveTarget[];
  generation?: Generation;
  generationAny?: Generation[];
}

export interface ItemFilter {
  name?: string | string[];
  category?: ItemCategory;
  categoryAny?: ItemCategory[];
  tags?: ItemTag[];
  tagsAny?: ItemTag[];
  generation?: Generation;
  generationAny?: Generation;
}

export interface AbilityFilter {
  name?: string | string[];
  tags?: AbilityTag[];
  tagsAny?: AbilityTag[];
  generation?: Generation;
  generationAny?: Generation[];
}

export interface NatureFilter {
  name?: string | string[];
  increased?: StatKey;
  increasedAny?: StatKey[];
  decreased?: StatKey;
  decreasedAny?: StatKey[];
  neutral?: boolean;
}


export interface TypeFilter {
  type?: PokemonType;
  typeAny?: PokemonType[];
  generation?: Generation;
  generationAny?: Generation[];
  weaknesses?: PokemonType[];
  resistances?: PokemonType[];
  immunities?: PokemonType[];
}
