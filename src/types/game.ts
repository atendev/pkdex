import type { GameId, Generation, Region } from "./index.js";

export interface Game {
  id: GameId;
  name: string;
  generation: Generation;
  versionGroup: string;
  regions: Region[];
  sortOrder: number;
  releaseDate?: string;
}
