import type {
  SpeciesId, SpeciesName, Generation, PokemonType, StatTable,
  AbilityId, EggGroup,
  FormeType,
  EvolutionChainId,
  GrowthRate,
  GameId
} from "./index.js";
import type { SpeciesTag } from "./tag.js";

export interface AbilitySlot {
  slot: 1 | 2 | 'H' | 'S'; // 1 for first ability, 2 for second, 'H' for hidden ability, 'S' for special ability
  ability: AbilityId;
}

export type FormeIndex = Record<SpeciesId, {
  id: SpeciesId;
  name: SpeciesName;
  type: FormeType;
  hasBattleDifferences: boolean;
  isCosmetic: boolean;
  introducedIn: Generation;
}>;

export interface PokedexEntry {
  game: GameId;
  text: string;
}

export interface Pokemon {
  id: SpeciesId; // Slug for pokemon, e.g. "bulbasaur", "mr-mime", "urshifu-single-strike"
  name: SpeciesName;
  category: string; // e.g. "Seed Pokémon", "Jellyfish Pokémon"

  // Forms
  baseForme?: SpeciesId; // slug for base forme
  isCosmetic?: boolean; // true if this is a purely cosmetic forme with no battle differences
  formes?: FormeIndex; // List of forms, only on the base forme

  // Identity
  num: number;
  generation: Generation;
  tags: SpeciesTag[];
  flavorTextEntries: PokedexEntry[];

  // Evolution Info
  evolutionChain?: EvolutionChainId;

  // Battle Info
  types: [PokemonType, PokemonType?];
  baseStats: StatTable;
  abilities: [AbilitySlot, AbilitySlot?, AbilitySlot?, AbilitySlot?];
  evYield: Partial<StatTable>;

  // Breeding Info
  heightm?: number;
  weightkg?: number;
  eggGroups: EggGroup[];
  hatchSteps: number;
  genderRatio: {
    M: number;
    F: number;
  } | 'genderless';
  catchRate: number;
  baseExp: number;
  baseFriendship: number;
  growthRate?: GrowthRate;
}
