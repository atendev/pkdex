import { z } from 'zod';
import { SIMULATOR_TAGS } from '../build/lib/simulatorTags.ts';
import { orMissing } from '../history/markers.ts';
import { HistorySchema } from './moves.ts';
import { BerrySchema } from './berry.ts';
import { Availability, DescriptionTexts, Id, Stats, base } from './primitives.ts';
import { ItemSpriteSchema } from './sprite.ts';

/** Closed sets generated from the PokeAPI snapshot (spec 6.5). A new PokeAPI value fails the build until it is added here. */
export const ITEM_CATEGORIES = ["all-machines", "all-mail", "apricorn-balls", "apricorn-box", "bad-held-items", "baking-only", "catching-bonus", "choice", "collectibles", "curry-ingredients", "data-cards", "dex-completion", "dynamax-crystals", "effort-drop", "effort-training", "event-items", "evolution", "flutes", "gameplay", "healing", "held-items", "in-a-pinch", "jewels", "loot", "medicine", "mega-stones", "memories", "miracle-shooter", "mulch", "nature-mints", "other", "picky-healing", "picnic", "plates", "plot-advancement", "pp-recovery", "revival", "sandwich-ingredients", "scarves", "special-balls", "species-candies", "species-specific", "spelunking", "standard-balls", "stat-boosts", "status-cures", "tera-shard", "tm-materials", "training", "type-enhancement", "type-protection", "unused", "vitamins", "z-crystals"] as const;
export const ITEM_POCKETS = ["battle", "berries", "key", "machines", "mail", "medicine", "misc", "pokeballs"] as const;
/** Pockets a generation's bag has and PokeAPI has none of, which only history holds. */
export const PAST_POCKETS = ["candy-jar", "catching", "ingredients", "mega-stones", "picnic", "rotom-powers", "tm-materials", "treasures", "z-crystals"] as const;

/** `name` and `introducedIn` hold a `no-source` marker only through `exceptions/absent-fields.json` (spec 3.1, 6.1). */
export const ItemSchema = z.object({
  ...base,
  name: orMissing(base.name),
  introducedIn: orMissing(base.introducedIn),
  category: z.enum(ITEM_CATEGORIES),
  pocket: z.enum([...ITEM_POCKETS, ...PAST_POCKETS]),
  availability: Availability.optional(),
  effect: z.string().optional(),
  shortEffect: z.string().optional(),
  flavorText: DescriptionTexts.optional(),
  berry: BerrySchema.optional(),
  level: z.number().int().min(1).max(3).optional(),
  plushEffect: z.object({
    expBonus: z.number().positive().optional(),
    prizeMultiplier: z.number().positive().optional(),
    smallCrystalShards: z.object({ min: z.number().int(), max: z.number().int() }).strict().optional(),
    largeCrystalShards: z.object({ min: z.number().int(), max: z.number().int() }).strict().optional(),
    playerHp: z.number().int().positive().optional(),
    catchBonus: z.number().positive().optional(),
  }).strict().optional(),
  hpRestored: z.number().int().positive().optional(),
  fling: z.object({ power: z.number().int(), status: z.string().optional(), volatileStatus: z.string().optional() }).strict().optional(),
  naturalGift: orMissing(z.object({ power: z.number().int(), type: Id }).strict()).optional(),
  price: z.object({ buy: z.number().int().optional(), sell: z.number().int().optional() }).strict().optional(),
  history: HistorySchema.optional(),
  type: Id.optional(),
  boosts: Stats.partial().optional(),
  ignoresKlutz: z.literal(true).optional(),
  users: z.array(Id).min(1).optional(),
  zMoveBase: Id.optional(),
  locksMove: z.literal(true).optional(),
  simulatorTags: z.array(z.enum(SIMULATOR_TAGS)).min(1).optional(),
  attributes: z.array(z.string().min(1)).min(1).optional(),
  sprites: ItemSpriteSchema.optional(),
}).strict();

export type Item = z.infer<typeof ItemSchema>;
