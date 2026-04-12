import type { GameId, LocationId, Region, SpeciesId } from "./index.js";


export type EncounterMethod =
  | 'walk'
  | 'surf'
  | 'old-rod'
  | 'good-rod'
  | 'super-rod'
  | 'rock-smash'
  | 'headbutt'
  | 'gift'
  | 'static'
  | 'other';

export type EncounterCondition =
  | 'morning' | 'day' | 'night'
  | 'swarm'
  | 'other';

export interface Encounter {
  species: SpeciesId;
  method: EncounterMethod;
  games: GameId[];
  minLevel: number;
  maxLevel: number;
  rate: number; // percentage chance of encounter, e.g. 5 for 5%
  conditions?: EncounterCondition[];
}

export interface LocationArea {
  name: string;
  encounters: Encounter[];
}

export interface Location {
  id: LocationId;
  name: string;
  region: Region;
  games: GameId[];
  areas: LocationArea[];
}
