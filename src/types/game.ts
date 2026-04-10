import type { GameId, Generation, Region } from ".";

export interface Game {
  id: GameId;
  name: string;
  generation: Generation;
  versionGroup: string;
  regions: Region[];
  sortOrder: number;
  releaseDate?: string;
}
