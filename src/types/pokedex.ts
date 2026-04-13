import type { PokedexId, Region, SpeciesId } from ".";


export interface PokedexEntry {
  id: SpeciesId;
  entryNumber: number;
  name: string;
}

export interface Pokedex {
  id: PokedexId;
  name: string;
  region: Region;
  description: string;
  isMainSeries: boolean;
  entries: PokedexEntry[];
}
