import type { GameId, Generation, PokedexId, Region, SpeciesId, VersionGroupName } from "./index.js";


export interface PokedexRegistry {
  id: SpeciesId;
  entryNumber: number;
  name: string;
}

export interface Pokedex {
  id: PokedexId;
  name: string;
  generation: Generation;
  region: Region;
  description: string;
  isMainSeries: boolean;
  expansions?: PokedexId[];
  isDLC: boolean;
  parentPokedex?: PokedexId;
  versionGroup: VersionGroupName;
  games: GameId[];
  entries: PokedexRegistry[];
}
