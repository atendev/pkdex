import type { EggGroup, MoveCategory, MoveTarget } from "@pkmn/dex";
import type { Generation, PokemonType, StatKey } from ".";
import type { AbilityTag, ItemTag, MoveTag, SpeciesTag } from "./tag";
import type { ItemCategory } from "./item";

export interface PokemonFilter {
  type?: PokemonType | PokemonType[];
  typeAny?: PokemonType[];
  eggGroup?: EggGroup;
  generation?: Generation;
  tags?: SpeciesTag[];
  tagsAny?: SpeciesTag[];
  isLegendary?: boolean;
  isMega?: boolean;
  isParadox?: boolean;
  isMythical?: boolean;
  isBaby?: boolean;
}

export interface MoveFilter {
  type?: PokemonType;
  category?: MoveCategory;
  tags?: MoveTag[];
  minPower?: number;
  maxPower?: number;
  priority?: number;
  target?: MoveTarget;
  generation?: Generation;
}

export interface ItemFilter {
  category?: ItemCategory;
  tags?: ItemTag[];
  generation?: Generation;
}

export interface AbilityFilter {
  tags?: AbilityTag[];
  generation?: Generation;
}

export interface NatureFilter {
  increased?: StatKey;
  decreased?: StatKey;
  neutral?: boolean;
}
