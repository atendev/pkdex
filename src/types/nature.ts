import type { NatureId, StatKey } from "./index.js";

export interface Nature {
  id: NatureId;
  name: string;
  increased: StatKey | null;
  decreased: StatKey | null;
}
