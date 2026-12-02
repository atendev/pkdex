import { z } from 'zod';
import { Id } from './primitives.ts';

export const SPRITE_VARIANTS = ['front', 'front-shiny', 'front-female', 'front-shiny-female', 'back', 'back-shiny', 'back-female', 'back-shiny-female'] as const;

/** Sprite set → variant → file stem (spec 9.4). Folders, extensions and hosts are never stored. */
export const SpriteMapSchema = z.record(z.string().min(1), z.partialRecord(z.enum(SPRITE_VARIANTS), z.string().min(1)));

/** `sprites/{speciesId}.json`. A default appearance has no record of its own (spec 9.2). */
export const SpriteFileSchema = z.object({
  species: Id,
  formes: z.record(Id, SpriteMapSchema),
  appearances: z.array(z.object({ forme: Id, appearance: Id, sprites: SpriteMapSchema }).strict()),
}).strict();

/** An item's single stem (spec 6.5). */
export const ItemSpriteSchema = z.object({ default: z.string().min(1) }).strict();

export type SpriteMap = z.infer<typeof SpriteMapSchema>;
export type SpriteFile = z.infer<typeof SpriteFileSchema>;
