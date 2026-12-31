import { z } from 'zod';
import { Id } from './primitives';

export const SHOP_CURRENCIES = ['pokedollar', 'coin', 'battle-point', 'watt', 'league-point', 'blueberry-point', 'colorful-screw', 'victory-point', 'poke-coupon'] as const;
export type ShopCurrency = (typeof SHOP_CURRENCIES)[number];

const count = z.number().int().positive();

export const ShopConditionSchema = z.object({
  badges: count.optional(), trials: count.optional(), gameVersion: z.string().regex(/^\d+\.\d+\.\d+$/).optional(),
  nationalDex: z.literal(true).optional(), postgame: z.literal(true).optional(), other: z.literal(true).optional(),
}).strict();
export type ShopCondition = z.infer<typeof ShopConditionSchema>;

export const ShopSchema = z.object({
  id: Id,
  games: z.array(Id).min(1),
  location: Id.optional(),
  name: z.string().min(1).optional(),
  stock: z.array(z.object({
    item: Id,
    price: z.number().int().nonnegative(),
    currency: z.enum(SHOP_CURRENCIES),
    quantity: count.optional(),
    limit: count.optional(),
    condition: ShopConditionSchema.optional(),
  }).strict()).min(1),
}).strict();

export const ShopIndexSchema = z.array(ShopSchema.omit({ stock: true }));

export const ItemPickupSchema = z.object({
  game: Id, location: Id, item: Id, count: count.optional(), hidden: z.literal(true).optional(),
}).strict();
