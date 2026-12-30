import { z } from 'zod';
import { Id, Name } from './primitives.ts';

const Crops = z.array(z.object({ items: z.array(Id).min(1), min: z.number().int().nonnegative(), max: z.number().int().positive() }).strict()).min(1);

/** One entry of `farm-harvests.json`. */
export const FarmHarvestSchema = z.object({
  id: Id,
  name: Name,
  versionGroup: z.literal('legends-arceus'),
  cost: z.number().int().positive(),
  pokemonToCatch: z.number().int().nonnegative(),
  unlockedByRequest: z.number().int().positive().optional(),
  crops: Crops,
  bumperCrops: Crops.optional(),
}).strict();
