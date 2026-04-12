// src/types/type.ts
import type { TypeId, Generation, PokemonType } from "./index.js";

export interface Type {
  id: TypeId;
  name: PokemonType;
  generation: Generation;
  immunities: PokemonType[];
  weaknesses: PokemonType[];
  resistances: PokemonType[];
}
