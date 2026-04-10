import type { MoveName } from "@pkmn/data";
import type { MoveId, Generation, PokemonType, StatKey } from ".";
import type { MoveTag } from "./tag";

export type MoveCategory = 'Physical' | 'Special' | 'Status';
export type MoveTarget =
  'adjacentAlly' | 'adjacentAllyOrSelf' | 'adjacentFoe' | 'all' |
  'allAdjacent' | 'allAdjacentFoes' | 'allies' | 'allySide' | 'allyTeam' |
  'any' | 'foeSide' | 'normal' | 'randomNormal' | 'scripted' | 'self';

export interface Move {
  id: MoveId;
  name: MoveName;
  generation: Generation;
  tags: MoveTag[];

  type: PokemonType;
  category: MoveCategory;
  power: number | null;
  accuracy: number | null;
  pp: number;
  priority: number;
  target: MoveTarget;

  effectChance?: number;
  effect?: string;
  shortEffect?: string;

  variablePower?: string; // e.g. "1.5x if the user is burned"
  variableAccuracy?: string; // e.g. "100% if the target is paralyzed"

  // Stat Changes
  statChanges?: {
    stat: StatKey;
    change: number;
    target: 'user' | 'opponent' | 'both';
  }[];

  zMove?: {
    basePower: number;
    effect?: string;
  };
  maxMove?: {
    id: MoveId;
    basePower: number;
  }
}
