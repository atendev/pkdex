import type { Generation, ItemId, ItemName, PokemonType } from "./index.js";
import type { ItemTag } from "./tag.js";

export type ItemCategory =
  | 'hold'
  | 'berry'
  | 'medicine'
  | 'ball'
  | 'tm-hm'
  | 'key'
  | 'evolution'
  | 'treasure'
  | 'ingredient'
  | 'other';

export interface Item {
  id: ItemId;
  name: ItemName;
  num: number;
  generation: Generation;
  category: ItemCategory;
  tags: ItemTag[];

  effect: string;
  shortEffect: string;

  flingPower: number | null;
  flingEffect?: string;

  naturalGiftPower?: number;
  naturalGiftType?: PokemonType;
}
