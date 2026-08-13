import type { GameId, Generation, MoveId, SpeciesId, VersionGroupName } from "./index.js";

export type LearnMethod =
  | 'level-up'
  | 'machine'
  | 'train'
  | 'tm'
  | 'hm'
  | 'tr' // Gen 8 Technical Record
  | 'tutor'
  | 'egg'
  | 'event'
  | 'reminder'
  | 'transfer'
  | 'form-change'
  | 'other';

export interface LearnRecord {
  method: LearnMethod;
  generation: Generation;
  versionGroup?: VersionGroupName; // e.g. 'red-blue', 'sword-shield'
  games: GameId[];
  level?: number; // for level-up method
  machineNumber?: number; // for TM/HM/TR methods, e.g. TM01, HM02, TR15
}

export interface Learnset {
  speciesId: SpeciesId;
  moves: Record<MoveId, LearnRecord[]>;
}
