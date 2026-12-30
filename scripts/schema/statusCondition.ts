import { z } from 'zod';
import { MissingSchema, orMissing } from '../history/markers.ts';
import { Id, Name } from './primitives.ts';

export const STATUS_CONDITIONS = ['burn', 'freeze', 'frostbite', 'paralysis', 'poison', 'bad-poison', 'sleep', 'drowsy', 'confusion', 'infatuation', 'obscured', 'primed', 'fixated', 'splinters'] as const;
export type StatusConditionId = (typeof STATUS_CONDITIONS)[number];
export const STATUS_REPLACES = ['freeze', 'sleep'] as const;
export const STATUS_PERSISTENCE = ['stays', 'counter-resets', 'becomes-poison', 'ends'] as const;

/** Display names for `status-conditions.json`. */
export const STATUS_CONDITION_NAMES: Readonly<Record<StatusConditionId, string>> = {
  burn: 'Burn', freeze: 'Freeze', frostbite: 'Frostbite', paralysis: 'Paralysis', poison: 'Poison', 'bad-poison': 'Bad poison', sleep: 'Sleep', drowsy: 'Drowsy',
  confusion: 'Confusion', infatuation: 'Infatuation', obscured: 'Obscured', primed: 'Primed', fixated: 'Fixated', splinters: 'Splinters',
};

const count = z.number().int().positive();
const multiplier = z.number().positive();
const fraction = z.tuple([count, count]);
const ids = z.array(Id).min(1);

/**
 * What a status does in the version groups it names. Every field but `versionGroups` is absent when the status does not do that in those groups, and holds a
 * `no-source` marker when the games have the value and no source states it.
 */
export const StatusConditionRuleSchema = z.object({
  versionGroups: ids,
  residualDamage: orMissing(fraction).optional(),
  residualGrows: orMissing(z.literal(true)).optional(),
  residualMaxSteps: count.optional(),
  attack: multiplier.optional(),
  physicalDamageDealt: multiplier.optional(),
  specialDamageDealt: multiplier.optional(),
  damageDealt: multiplier.optional(),
  damageTaken: multiplier.optional(),
  speed: orMissing(multiplier).optional(),
  cooldownMultiplier: multiplier.optional(),
  failChance: orMissing(fraction).optional(),
  mayFailToAct: z.literal(true).optional(),
  selfHit: orMissing(z.object({ chance: fraction, power: count }).strict()).optional(),
  hitPower: count.optional(),
  thawChance: orMissing(fraction).optional(),
  thawsOnTurn: count.optional(),
  thawedBy: orMissing(z.object({ types: ids.optional(), moves: ids.optional(), exceptMoves: ids.optional(), triAttackChance: fraction.optional() }).strict()).optional(),
  minTurns: orMissing(count).optional(),
  maxTurns: orMissing(count).optional(),
  turnWeights: z.array(count).min(2).optional(),
  outOfBattle: orMissing(z.object({ damage: count, steps: count.optional(), seconds: count.optional(), stopsAtOneHp: z.literal(true).optional() }).strict()).optional(),
  immuneTypes: orMissing(ids).optional(),
  immuneToMoves: z.array(z.object({ types: ids.optional(), moveType: Id, exceptMoves: ids.optional() }).strict()).min(1).optional(),
  blockedByWeather: ids.optional(),
  inflictedMoreIn: ids.optional(),
  failsMoreIn: ids.optional(),
  onSwitch: z.union([z.enum(STATUS_PERSISTENCE), MissingSchema]).optional(),
  afterBattle: z.union([z.enum(STATUS_PERSISTENCE), MissingSchema]).optional(),
  captureBonus: orMissing(z.union([
    z.object({ threshold: count, shake: count }).strict(),
    z.object({ add: z.number().int().nonnegative() }).strict(),
    z.object({ multiply: multiplier }).strict(),
  ])).optional(),
}).strict();
export type StatusRule = z.infer<typeof StatusConditionRuleSchema>;

/** One entry of `status-conditions.json`. */
export const StatusConditionSchema = z.object({
  id: z.enum(STATUS_CONDITIONS),
  name: Name,
  replaces: z.enum(STATUS_REPLACES).optional(),
  rules: z.array(StatusConditionRuleSchema).min(1),
}).strict().refine(
  s => new Set(s.rules.flatMap(r => r.versionGroups)).size === s.rules.reduce((n, r) => n + r.versionGroups.length, 0),
  'a version group appears in one rule only',
);
