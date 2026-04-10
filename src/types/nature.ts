import type { NatureId, StatKey } from ".";

export interface Nature {
  id: NatureId;
  name: string;
  increased: StatKey | null;
  decreased: StatKey | null;
}
