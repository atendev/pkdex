import type { EvolutionChainId, ItemId, LocationId, MoveId, PokemonType, Region, SpeciesId } from "./index.js";

export type EvolutionTriggerName =
  | "level-up"
  | "trade"
  | "use-item"
  | "shed"
  | "spin"
  | "tower-of-darkness"
  | "tower-of-waters"
  | "three-critical-hits"
  | "take-damage"
  | "other"
  | "agile-style-move"
  | "strong-style-move"
  | "recoil-damage"
  | "use-move"
  | "three-defeated-bisharp"
  | "gimmmighoul-coins";

export interface EvolutionTrigger {
  name: EvolutionTriggerName;
  description: string;
}

export interface EvolutionDetail {
  trigger: EvolutionTrigger;
  item?: ItemId;
  gender?: 'M' | 'F';
  heldItem?: ItemId;
  knownMove?: MoveId;
  knownMoveType?: PokemonType;
  minLevel?: number;
  minHappiness?: number;
  minBeauty?: number;
  minAffection?: number;
  needsMultiplayer?: boolean;
  needsOverworldRain?: boolean;
  partySpecies?: SpeciesId;
  partyType?: PokemonType;
  relativePhysicalStats?: -1 | 0 | 1; // -1: Attack < Defense, 0: Attack = Defense, 1: Attack > Defense
  timeOfDay?: 'day' | 'night';
  tradeSpecies?: SpeciesId;
  turnUpsideDown?: boolean;
  region?: Region; // Regional form requirement, e.g. Ursaring must be in Hisui to evolve into Ursaluna
  location?: LocationId; // More specific location
  baseForme?: SpeciesId;

  usedMove?: MoveId; // move that must be used to evolve
  minMoveCount?: number; // minimum number of times the usedMove must be used

  minSteps?: number;
  minDamageTaken?: number;
}

export interface ChainLink {
  species: SpeciesId;
  evolutionDetails: EvolutionDetail[];
  evolvesTo: ChainLink[];
}

export interface EvolutionChain {
  id: EvolutionChainId;
  babyTriggerItem: ItemId | null;
  baseSpecies: SpeciesId; // Root species that doesn't evolve from anything else
  allSpecies: SpeciesId[]; // All species in this evolution chain, including the base species for easier parsing
  chain: ChainLink;
}
