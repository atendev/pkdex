import { z } from 'zod';
import { orMissing } from '../history/markers.ts';
import { Id } from './primitives.ts';

export const STAT_FORMULAS = ['generation-1', 'standard', 'lets-go', 'legends-arceus', 'champions'] as const;
export const TRAINING_KINDS = ['stat-experience', 'effort-values', 'awakening-values', 'effort-levels', 'stat-points'] as const;
export const AT_CAP = ['refuses', 'clamps'] as const;
export const TRAINED_STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;

const count = z.number().int().positive();
const ids = z.array(Id).min(1);
const stats = z.array(z.enum(TRAINED_STATS)).min(1);
const versionGroups = { versionGroups: ids };

export const StatRuleSchema = z.object({
  ...versionGroups,
  formula: z.enum(STAT_FORMULAS),
  constants: z.record(z.string(), z.number()),
  level: z.object({ max: count, fixed: count.optional() }).strict(),
  individualValues: z.object({ kind: z.enum(['iv', 'dv']), min: z.number().int(), max: count }).strict().optional(),
  training: z.object({
    kind: z.enum(TRAINING_KINDS),
    perStatMax: orMissing(count).optional(),
    totalMax: orMissing(count).optional(),
    pointsPerStat: count.optional(),
    yieldFrom: z.enum(['base-stats', 'effort-yield']).optional(),
    effortValueConversion: z.object({ firstPoint: count, nextPoint: count }).strict().optional(),
  }).strict(),
  natureMultipliers: z.object({ raised: z.number(), neutral: z.number(), lowered: z.number() }).strict().optional(),
  friendshipBonus: z.object({ maxFriendship: count, steps: count, percentPerStep: count }).strict().optional(),
  hyperTraining: orMissing(z.object({ minLevel: count, countsAsIv: count.optional(), minEffortLevel: count.optional() }).strict()).optional(),
  combatPower: z.object({ max: count, levelMultiplier: count, levelDivisor: count, awakeningLevelMultiplier: count, awakeningLevelDivisor: count, awakeningBonus: count }).strict().optional(),
  oneHpBaseStat: count.optional(),
}).strict();

export const TrainingItemSchema = z.object({
  ...versionGroups,
  item: Id,
  stats: stats.optional(),
  amount: z.number().int(),
  upTo: count.optional(),
  atCap: orMissing(z.enum(AT_CAP)),
  minLevel: count.optional(),
  dropsTo: z.object({ above: count, to: count }).strict().optional(),
}).strict();

export const TrainingModifierSchema = z.object({
  ...versionGroups,
  source: Id,
  multiply: z.number().positive().optional(),
  add: z.object({ stat: z.enum(TRAINED_STATS), amount: count }).strict().optional(),
  speed: z.number().positive().optional(),
}).strict();

export const CandyCostSchema = z.object({
  ...versionGroups,
  size: z.enum(['regular', 'l', 'xl', 'species']),
  from: count,
  to: count,
  cost: count,
}).strict();

export const StatRulesSchema = z.object({
  rules: z.array(StatRuleSchema),
  items: z.array(TrainingItemSchema),
  modifiers: z.array(TrainingModifierSchema),
  candyCosts: z.array(CandyCostSchema),
}).strict();

export type StatRulesFile = z.infer<typeof StatRulesSchema>;
export type StatRule = z.infer<typeof StatRuleSchema>;
export type TrainingItem = z.infer<typeof TrainingItemSchema>;
export type TrainingModifier = z.infer<typeof TrainingModifierSchema>;
export type CandyCost = z.infer<typeof CandyCostSchema>;
