import type { AbilityId, AbilityName, Generation } from "./index.js";
import type { AbilityTag } from "./tag.js";

export interface Ability {
  id: AbilityId;
  name: AbilityName;
  generation: Generation;
  tags: AbilityTag[];

  effect: string;
  shortEffect: string;
}
