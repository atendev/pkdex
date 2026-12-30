import { z } from 'zod';
import { orMissing } from '../history/markers.ts';
import { Id } from './primitives.ts';
import { TRAINED_STATS } from './statRules.ts';

const count = z.number().int().positive();
const whole = z.number().int().nonnegative();
const name = z.string().min(1);
const versionGroups = z.array(Id).min(1);
const itemCount = z.object({ item: Id, count }).strict();

const paldeaMeals = z.object({
  versionGroups,
  eateries: z.array(z.object({
    id: Id, name, versionGroups, currency: z.enum(['pokedollar', 'blueberry-point']),
    branches: z.array(z.object({ location: Id, count }).strict()).min(1),
    dishes: z.array(z.object({
      id: Id, name, price: count,
      mealPowers: z.array(z.object({ power: Id, type: Id.optional(), level: orMissing(count) }).strict()).min(1),
      text: name.optional(), locations: z.array(Id).min(1).optional(),
    }).strict()).min(1),
  }).strict()),
}).strict();

const menu = z.array(z.object({ name, price: count, condition: z.object({ sideMission: count }).strict().optional() }).strict()).min(1);

const lumioseCafes = z.object({
  versionGroups,
  effect: z.object({ healsParty: z.boolean(), raisesFriendshipOf: z.literal('lead'), friendship: orMissing(count) }).strict(),
  cafes: z.array(z.object({ id: Id, name, location: Id, menus: z.object({ coffee: menu.optional(), tea: menu.optional(), other: menu.optional() }).strict() }).strict()),
}).strict();

const lumioseRestaurants = z.object({
  versionGroups,
  restaurants: z.array(z.object({
    id: Id, name, location: Id,
    xy: z.object({
      price: count,
      meals: z.array(z.object({ format: z.enum(['double', 'triple', 'rotation']), turns: z.array(count).min(1) }).strict()).min(1),
      perfectReward: itemCount,
      discountStyle: count,
      access: z.object({ champion: z.boolean(), style: count.optional() }).strict().optional(),
    }).strict(),
    legendsZa: z.object({
      price: count, courses: count, rewards: z.array(itemCount).min(1), condition: z.object({ sideMission: count }).strict(),
      opponentsAtOnce: count.optional(), countsForMablesResearch: z.boolean().optional(),
    }).strict(),
  }).strict()),
  xyRules: z.object({ rewardLostPerFaint: count, rewardLostPerTurnOff: count, discountPercent: count, tip: count, healsBetweenCourses: z.boolean() }).strict(),
  legendsZaRules: z.object({ healsBetweenCourses: z.boolean() }).strict(),
}).strict();

const groups = z.array(count).length(2);
const juiceShoppe = z.object({
  versionGroups,
  juices: z.array(z.object({
    id: Id, name, effect: z.enum(['friendship', 'effort-values', 'level', 'reset-effort-values']), stat: z.enum(TRAINED_STATS).optional(), unitPrice: count.optional(),
    premade: z.object({ min: count, max: count, style: whole }).strict().optional(),
    mix: z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('two-colors') }).strict(),
      z.object({ kind: z.literal('one-color'), color: name }).strict(),
      z.object({ kind: z.literal('pair'), items: z.array(Id).length(2), levels: count.optional() }).strict(),
    ]),
  }).strict()),
  berries: z.array(z.object({ item: Id, color: name, group: count }).strict()),
  strengths: z.object({
    twoColors: z.array(z.object({ groups, amount: count }).strict()),
    sameBerry: z.array(z.object({ group: count, amount: count }).strict()),
    differentBerries: z.array(z.object({ groups, amount: count }).strict()),
  }).strict(),
  rules: z.object({
    friendshipFromEffortJuice: count, premadePerDay: count, mixesPerDay: count,
    choices: z.array(z.object({ style: whole, count }).strict()),
    sodaEvolves: z.boolean(), sodaTeachesMoves: z.boolean(),
  }).strict(),
}).strict();

const alolaFood = z.object({
  versionGroups,
  malasadas: z.array(z.object({
    id: Id, name, flavor: z.enum(['spicy', 'dry', 'sweet', 'bitter', 'sour']).optional(), price: count, locations: z.array(Id).min(1),
    schedule: z.object({ daysOnSale: count, daysOffSale: count, startsAt: z.literal('off-sale') }).strict().optional(),
  }).strict()),
  maxFullnessLevel: count,
  drinks: z.array(z.object({ id: Id, name }).strict()),
  drinkPrice: count,
  cafes: z.array(z.object({ location: Id, drinks: z.array(Id).length(3) }).strict()),
  dailyBonus: z.object({ versionGroups: orMissing(versionGroups), days: z.array(z.object({ day: name, item: Id }).strict()) }).strict(),
  beanRewards: z.object({ versionGroups: orMissing(versionGroups), rewards: z.array(z.object({ beansFed: count, item: Id }).strict()) }).strict(),
}).strict();

const FILES = {
  'paldea-meals': paldeaMeals, 'lumiose-cafes': lumioseCafes, 'lumiose-restaurants': lumioseRestaurants, 'juice-shoppe': juiceShoppe, 'alola-food': alolaFood,
};
export const EateriesSchema = z.object(FILES).strict();
export type EateryFiles = z.infer<typeof EateriesSchema>;
