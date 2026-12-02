import type { Generation, ItemId, ItemName, PokemonType, SpeciesId } from "./index.js";

/** A PokeAPI item category slug, such as `standard-balls` or `held-items`. The closed set lives in the build schema. */
export type ItemCategory = string;

/** A PokeAPI item pocket slug, such as `pokeballs` or `berries`. */
export type ItemPocket = 'battle' | 'berries' | 'key' | 'machines' | 'mail' | 'medicine' | 'misc' | 'pokeballs';

/** Where @pkmn places the item. Present exactly when @pkmn has the item. */
export type ItemAvailability = 'standard' | 'past' | 'future' | 'lgpe' | 'unobtainable';

/** One item record (spec 6.5). Fields with no upstream value are absent, never null. */
export interface Item {
  id: ItemId;
  name?: ItemName;
  sourceIds: { showdown?: string; pokeapi?: string };
  introducedIn?: Generation;
  category: ItemCategory;
  pocket: ItemPocket;
  availability?: ItemAvailability;
  effect?: string;
  shortEffect?: string;
  fling?: { power: number; status?: string; volatileStatus?: string };
  naturalGift?: { power: number; type: PokemonType };
  type?: PokemonType;
  users?: SpeciesId[];
  attributes?: string[];
  sprites?: { default: string };
}
