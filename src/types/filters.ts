import type { EggGroup, EvolutionTrigger, GameId, Generation, ItemId, LearnMethod, MoveCategory, MoveId, MoveTarget, PokemonType, Region, SpeciesId, StatKey } from "./index.js";
import type { AbilityTag, ItemTag, MoveTag, SpeciesTag } from "./tag.js";
import type { ItemCategory } from "./item.js";

export type Excluded<T extends string> = `!${T}`;
export type NotWrapper<T> = { not: T };
export type FilterValue<T> = T extends string
  ? T | Excluded<T> | NotWrapper<T>
  : T | NotWrapper<T>;

export type FilterField<T> = FilterValue<T> | FilterValue<T>[];

export interface PokemonFilter {
  name?: FilterField<string>;
  baseSpecies?: FilterField<SpeciesId>;
  type?: FilterField<PokemonType>;
  eggGroup?: FilterField<EggGroup>;
  generation?: FilterField<Generation>;
  tags?: FilterField<SpeciesTag>;

  isLegendary?: boolean;
  isMega?: boolean;
  isParadox?: boolean;
  isMythical?: boolean;
  isBaby?: boolean;
  isCosmetic?: boolean;
}

{
  type: [
    { value: "Fire", exclude: false },
    { value: ["Flying", "Rock"] },
  ]
}

export interface MoveFilter {
  name?: FilterField<string>;
  type?: FilterField<PokemonType>;
  category?: FilterField<MoveCategory>;
  tags?: FilterField<MoveTag>;
  generation?: FilterField<Generation>;
  target?: FilterField<MoveTarget>;

  minPower?: number;
  maxPower?: number;
  priority?: number;
  priorityMin?: number;
  priorityMax?: number;
}

export interface ItemFilter {
  name?: FilterField<string>;
  category?: FilterField<ItemCategory>;
  tags?: FilterField<ItemTag>;
  generation?: FilterField<Generation>;
}

export interface AbilityFilter {
  name?: FilterField<string>;
  tags?: FilterField<AbilityTag>;
  generation?: FilterField<Generation>;
}

export interface NatureFilter {
  name?: FilterField<string>;
  increased?: FilterField<StatKey>;
  decreased?: FilterField<StatKey>;
  neutral?: boolean;
}


export interface TypeFilter {
  type?: FilterField<PokemonType>;
  generation?: FilterField<Generation>;
  weaknesses?: FilterField<PokemonType>;
  resistances?: FilterField<PokemonType>;
  immunities?: FilterField<PokemonType>;
}


export interface EvolutionChainFilter {
  species?: FilterField<SpeciesId>; // matches any in allSpecies
  babyTriggerItem?: FilterField<ItemId>;
}


export interface LearnsetFilter {
  species?: FilterField<SpeciesId>;
  move?: FilterField<MoveId>;
  method?: FilterField<LearnMethod>;
  generation?: FilterField<Generation>;
  game?: FilterField<GameId>;
}

export interface LocationFilter {
  name?: FilterField<string>;
  region?: FilterField<Region>;
  game?: FilterField<GameId>;
  species?: FilterField<SpeciesId>; // matches any encounter in any area
}
