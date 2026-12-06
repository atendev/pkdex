import { z } from 'zod';
import { Id } from './primitives.ts';

export const SPRITE_VARIANTS = ['front', 'front-shiny', 'front-female', 'front-shiny-female', 'back', 'back-shiny', 'back-female', 'back-shiny-female'] as const;

const Variant = z.enum(SPRITE_VARIANTS);
const Stem = z.string().min(1);

/** Sprite set → variant → file stem (spec 9.4), the logical shape. Folders, extensions and hosts are never stored. */
export const SpriteMapSchema = z.record(z.string().min(1), z.partialRecord(Variant, Stem));

/**
 * The on-disk encoding of one subject's sprite map. Most entries of a subject share one stem, so `stem` names
 * it once and `sets` lists the variants present per set. `stems` holds only the entries whose stem differs.
 */
export const SpriteEntrySchema = z.object({
  stem: Stem,
  sets: z.record(z.string().min(1), z.array(Variant).min(1)),
  stems: z.record(z.string().min(1), z.partialRecord(Variant, Stem)).optional(),
}).strict();

/** `sprites/{speciesId}.json`. A default appearance has no record of its own (spec 9.2). */
export const SpriteFileSchema = z.object({
  species: Id,
  formes: z.record(Id, SpriteEntrySchema),
  appearances: z.array(SpriteEntrySchema.extend({ forme: Id, appearance: Id }).strict()),
}).strict();

/** An item's single stem (spec 6.5). */
export const ItemSpriteSchema = z.object({ default: Stem }).strict();

export type SpriteVariant = (typeof SPRITE_VARIANTS)[number];
export type SpriteMap = z.infer<typeof SpriteMapSchema>;
export type SpriteEntry = z.infer<typeof SpriteEntrySchema>;
export type SpriteFile = z.infer<typeof SpriteFileSchema>;
