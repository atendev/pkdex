import { z } from 'zod';
import { orMissing } from '../history/markers.ts';
import { Id } from './primitives.ts';

/** A plain number, or a fraction as `[numerator, denominator]`. */
export const ValueSchema = z.union([z.number(), z.tuple([z.number().int(), z.number().int().positive()])]);

const versionGroups = { versionGroups: z.array(Id).min(1) };

/** One constant. `when` holds condition codes that all apply; `range` is the inclusive span of the input it covers, with `null` for no upper end. */
const factor = {
  ...versionGroups,
  id: Id,
  value: orMissing(ValueSchema).optional(),
  values: z.array(ValueSchema).min(1).optional(),
  when: z.array(Id).min(1).optional(),
  range: z.tuple([z.number(), z.number().nullable()]).optional(),
};

export const BattleFactorSchema = z.object(factor).strict();
export const BallRuleSchema = z.object({ ...factor, ball: Id }).strict();
export const CooldownRuleSchema = z.object({ ...factor, evidence: z.enum(['community']).optional() }).strict();

/** `changes[i]` applies from friendship `bands[i]` up to the next band. */
export const FriendshipRuleSchema = z.object({
  ...versionGroups,
  action: Id,
  bands: z.array(z.number().int().nonnegative()).min(1).optional(),
  changes: orMissing(z.array(orMissing(z.number().int())).min(1)),
}).strict();

export const ActiveAbilitySchema = z.object({ ...versionGroups, ability: Id }).strict();

const benefit = z.object({
  effect: Id, minPoints: z.number().int().positive(), multiplier: ValueSchema.optional(), chance: z.number().int().positive().optional(),
  accuracyReduction: z.number().int().positive().optional(), chanceMultiplier: z.number().int().positive().optional(),
}).strict();

export const AffectionRuleSchema = z.object({
  ...versionGroups,
  levels: z.array(z.object({ level: z.number().int().nonnegative(), minPoints: z.number().int().nonnegative() }).strict()).length(6),
  benefits: z.array(benefit).min(1),
  disabledIn: z.array(Id).min(1),
}).strict();

export const BattleRulesSchema = z.object({
  affection: z.array(AffectionRuleSchema),
  damage: z.array(BattleFactorSchema),
  multipliers: z.array(BattleFactorSchema),
  stages: z.array(BattleFactorSchema),
  criticalHits: z.array(BattleFactorSchema),
  catch: z.array(BattleFactorSchema),
  balls: z.array(BallRuleSchema),
  experience: z.array(BattleFactorSchema),
  friendship: z.array(FriendshipRuleSchema),
  cooldown: z.array(CooldownRuleSchema),
  plusMove: z.array(BattleFactorSchema),
  activeAbilities: z.array(ActiveAbilitySchema),
  frameRate: z.array(BattleFactorSchema),
  hyperMode: z.array(BattleFactorSchema),
}).strict();

export type BattleRulesFile = z.infer<typeof BattleRulesSchema>;
export type BattleFactor = z.infer<typeof BattleFactorSchema>;
export type BallRule = z.infer<typeof BallRuleSchema>;
export type CooldownRule = z.infer<typeof CooldownRuleSchema>;
export type FriendshipRule = z.infer<typeof FriendshipRuleSchema>;
export type AffectionRule = z.infer<typeof AffectionRuleSchema>;
export type ActiveAbility = z.infer<typeof ActiveAbilitySchema>;
