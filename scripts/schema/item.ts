import { z } from 'zod';
import { Availability, Id, base } from './primitives.ts';
import { ItemSpriteSchema } from './sprite.ts';

/** `category` and `pocket` are PokeAPI slugs. Their closed sets are generated from the snapshot at build time (spec 6.5). */
export const ItemSchema = z.object({
  ...base,
  category: z.string().min(1),
  pocket: z.string().min(1),
  availability: Availability.optional(),
  effect: z.string().optional(),
  shortEffect: z.string().optional(),
  fling: z.object({ power: z.number().int(), status: z.string().optional(), volatileStatus: z.string().optional() }).strict().optional(),
  naturalGift: z.object({ power: z.number().int(), type: Id }).strict().optional(),
  type: Id.optional(),
  users: z.array(Id).min(1).optional(),
  attributes: z.array(z.string().min(1)).min(1).optional(),
  sprites: ItemSpriteSchema.optional(),
}).strict();

export type Item = z.infer<typeof ItemSchema>;
