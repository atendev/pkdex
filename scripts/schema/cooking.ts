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
    sociability: count, spawnPercent: count, experienceRank: count, baseExperience: count.optional(),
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

const five = z.enum(['spicy', 'dry', 'sweet', 'bitter', 'sour']);
const fiveValues = z.partialRecord(five, z.number().int());
const condition = z.enum(['cool', 'beauty', 'cute', 'smart', 'tough']);
const weakening = z.array(z.object({ flavor: five, weakenedBy: five }).strict()).length(5);
const conditions = z.array(z.object({ flavor: five, condition }).strict()).length(5);
const multiplier = z.number().positive();

const poffins = z.object({
  versionGroups,
  flavorWeakening: weakening,
  tieOrder: z.array(five),
  cookTimeBase: count,
  levelCaps: z.array(z.object({ versionGroups, max: count }).strict()),
  kinds: z.array(z.object({
    name, foul: z.boolean().optional(), minLevel: count.optional(), noMistakes: z.boolean().optional(), flavorCount: count.optional(),
    flavors: z.array(five).optional(), versionGroups: versionGroups.optional(),
  }).strict()),
  foul: z.object({ randomFlavors: count, strength: count, negativeFlavors: z.object({ count, versionGroups }).strict() }).strict(),
  smoothness: z.object({
    sheenCap: count,
    floor: z.object({ min: count, versionGroups }).strict(),
    stirringBonus: z.object({ min: count, max: count, versionGroups }).strict(),
    amitySquareBonus: z.object({ max: count, versionGroups }).strict(),
  }).strict(),
  likedMultiplier: multiplier, dislikedMultiplier: multiplier,
  conditions,
  gift: z.object({ name, versionGroups, level: count, smoothness: count, flavors: fiveValues }).strict(),
  shop: z.object({ versionGroups, poffins: z.array(z.object({ level: count, flavors: fiveValues, smoothness: count, price: count }).strict()) }).strict(),
}).strict();

const colorNames = z.record(five, name);
const berrySets = z.array(z.array(Id).length(3)).length(5);

const pokeblocks = z.object({
  versionGroups,
  blending: z.object({
    versionGroups,
    flavorWeakening: weakening,
    tieOrder: z.array(five),
    speedBase: count,
    colors: z.object({ one: colorNames, two: colorNames, goldAbove: count, grayFlavors: count, whiteFlavors: count }).strict(),
    black: z.object({ sameBerry: z.boolean(), negativeFlavors: count, randomFlavors: count, strength: count }).strict(),
    feel: z.object({ subtractPerBerry: count, sheenCap: count }).strict(),
    likedMultiplier: multiplier, dislikedMultiplier: multiplier,
    conditions,
    npcs: z.object({
      ownBerries: z.array(Id).length(5), ownSets: berrySets, otherSets: berrySets,
      blendMaster: z.array(Id).length(5), blendMasterWhenOwn: z.array(Id).length(5),
      accuracy: z.array(z.object({ npc: name, minRpm: z.number(), perfect: whole, good: whole, miss: whole, ignore: whole, rpm: z.number() }).strict()),
    }).strict(),
  }).strict(),
  remake: z.object({
    versionGroups,
    points: z.object({ regular: count, plus: count }).strict(),
    regularPointsByConditionTotal: z.array(z.object({ minTotal: count, points: count }).strict()),
    affectionBonus: z.array(z.object({ minHearts: count, points: count }).strict()),
    conditionCap: count, rainbowBerryColors: count,
    berries: z.array(z.object({ item: Id, color: name, plusChance: z.enum(['very-low', 'low', 'medium', 'medium-high', 'high', 'guaranteed']) }).strict()),
  }).strict(),
  npcResults: z.array(z.object({ berry: name, blender: z.enum(['one-npc', 'two-npcs', 'three-npcs', 'blend-master']), color: name, level: whole }).strict()).optional(),
}).strict();

const puff = z.object({ id: Id, name, affection: count }).strict();
const pokePuffs = z.object({
  versionGroups,
  flavors: z.array(name),
  levels: z.array(puff), supreme: z.array(puff),
  /** Every puff: each level in each flavor, then the Supreme puffs. */
  puffs: z.array(Id),
  fullness: z.object({ perPuff: count, perBite: z.array(z.object({ bites: count, fullness: count }).strict()), max: count }).strict(),
  limit: count,
  cannotEat: z.array(Id),
}).strict();

const stat = z.enum(['power', 'stamina', 'skill', 'jump', 'speed']);
const aprijuice = z.object({
  versionGroups,
  apricorns: z.array(z.object({ item: Id, flavors: fiveValues }).strict()),
  stats: z.array(z.object({ flavor: five, stat }).strict()),
  tieOrder: z.array(five),
  blending: z.object({
    maxApricorns: count, drinksPerBatch: count, stepsToMix: count, flavorMax: count, totalFlavorMax: count, mildnessMax: count,
    stepsPerMildness: count, offFlavorMildnessLoss: count,
  }).strict(),
  boosts: z.object({ flavorMultiplier: multiplier, strongestBonus: count, penalty: z.array(z.object({ minMildness: whole, percent: count }).strict()) }).strict(),
  tastes: z.array(z.object({ rank: count, min: count, max: count }).strict()),
  stand: z.object({
    drinks: z.array(z.object({ flavors: fiveValues, mildness: whole, priceBase: whole }).strict()),
    price: z.object({ priceBaseDivisor: count, perFlavor: count, min: count, max: count }).strict(),
    places: count, placeStep: count,
  }).strict(),
}).strict();

const pokeBeans = z.object({
  versionGroups,
  varieties: z.array(z.object({ id: Id, name, colors: count, affection: count, plainBeansExchange: count, crateMinutes: count }).strict()),
  fullness: z.object({ upToThreeBites: count, fiveBites: count, max: count }).strict(),
  limits: z.object({ perKind: count, crate: z.array(count), cafeDaily: count, bottle: count, exchangeStopsAtPlainBeans: count }).strict(),
  cannotEat: z.array(Id),
}).strict();

export const CookingSchema = z.object({ sandwiches, curries, donuts, poffins, pokeblocks, 'poke-puffs': pokePuffs, aprijuice, 'poke-beans': pokeBeans }).strict();
export type CookingFiles = z.infer<typeof CookingSchema>;
