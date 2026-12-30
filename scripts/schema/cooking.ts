import { z } from 'zod';
import { Id } from './primitives.ts';

export const COOKING_FLAVORS = ['spicy', 'dry', 'sweet', 'bitter', 'sour', 'fresh', 'salty'] as const;

const flavor = z.enum(COOKING_FLAVORS);
const flavors = z.partialRecord(flavor, z.number().int());
const count = z.number().int().positive();
const whole = z.number().int().nonnegative();
const name = z.string().min(1);
const versionGroups = z.array(Id).min(1);
const values = z.record(z.string(), z.number());

const sandwiches = z.object({
  versionGroups,
  recipes: z.array(z.object({
    number: count, name, ingredients: z.array(Id).min(1),
    mealPowers: z.array(z.object({ power: Id, type: Id.optional(), level: count }).strict()).min(1),
    text: name.optional(),
  }).strict()),
  ingredients: z.array(z.object({ item: Id, flavors, powers: values, types: values }).strict()),
  rules: z.object({
    flavorBonus: count,
    flavorBonuses: z.array(z.object({ highest: flavor, second: flavor, power: Id }).strict()),
    flavorTieOrder: z.array(flavor), typeTieOrder: z.array(Id), typeSlots: z.array(count),
    levels: z.array(z.object({ level: count, minPowerValue: whole, minTypeValue: whole, minHerbaMystica: whole }).strict()),
    herbaMystica: z.object({ sparklingPower: count, singleType: count }).strict(),
    durationMinutes: count, maxIngredients: count,
  }).strict(),
  powers: z.array(z.object({ id: Id, name, effects: z.array(z.object({ level: count, values }).strict()) }).strict()),
}).strict();

const curries = z.object({
  versionGroups,
  curries: z.array(z.object({ number: count, name, keyIngredient: Id.optional(), taste: flavor.optional(), text: name.optional() }).strict()),
  ingredients: z.array(z.object({ item: Id, rarity: count }).strict()),
  experience: z.object({ ingredientRarityMultiplier: count, max: count }).strict(),
  friendship: z.object({ berryRarityDivisor: count }).strict(),
  ratings: z.array(z.object({
    id: Id, name, hpShare: z.number().positive(), restoresPp: z.boolean().optional(), curesStatus: z.boolean().optional(),
    sociability: count, spawnPercent: count, experienceRank: count,
  }).strict()),
  portions: z.object({ small: z.array(Id), large: z.array(Id) }).strict(),
  gifts: z.object({
    items: z.array(z.object({ item: Id, weight: count, locations: z.array(name).optional() }).strict()),
    friendshipChances: z.array(z.object({ minFriendship: count, percent: count }).strict()),
  }).strict(),
}).strict();

const budgets = z.array(z.object({ min: count, budget: count }).strict());

const donuts = z.object({
  versionGroups,
  powers: z.array(z.object({ power: name, level: count, type: name.optional(), flavor: flavor.optional(), text: name.optional(), adjective: name.optional() }).strict()),
  effects: z.array(z.object({ power: name, level: count, values }).strict()),
  kinds: z.array(z.object({ name, primaryFlavor: flavor.optional(), text: name.optional() }).strict()),
  special: z.array(z.object({ name, flavors, ingredient: Id, opens: name }).strict()),
  stars: z.array(z.object({ stars: count, flavorScore: count, multiplier: z.number().positive() }).strict()),
  butters: z.array(z.object({ item: Id, maxBerries: count }).strict()),
  powerRules: z.object({
    budgetByTotalFlavor: budgets, budgetBySingleFlavor: budgets,
    levelChances: z.array(z.object({ budget: count, cost1: z.number().optional(), cost2: z.number().optional(), cost3: z.number().optional() }).strict()),
    rainbowBonus: z.object({ perFlavor: count, maxBudget: count }).strict(),
  }).strict(),
}).strict();

export const CookingSchema = z.object({ sandwiches, curries, donuts }).strict();
export type CookingFiles = z.infer<typeof CookingSchema>;
