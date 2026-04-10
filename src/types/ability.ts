import type { AbilityId, AbilityName, Generation } from ".";
import type { AbilityTag } from "./tag";

export interface Ability {
  id: AbilityId;
  name: AbilityName;
  generation: Generation;
  tags: AbilityTag[];

  effect: string;
  shortEffect: string;
}
