import { z } from 'zod';
import { Id, Name } from './primitives.ts';

export const STATUS_CONDITIONS = ['frostbite', 'drowsy'] as const;
export const STATUS_REPLACES = ['freeze', 'sleep'] as const;

/** Display names for `status-conditions.json`. */
export const STATUS_CONDITION_NAMES: Readonly<Record<(typeof STATUS_CONDITIONS)[number], string>> = { frostbite: 'Frostbite', drowsy: 'Drowsy' };

/**
 * What a status does in the version groups it names. Every field but `versionGroups` is absent when the status does not do that in those groups: a missing field means
 * no such effect, not an unknown one.
 */
export const StatusConditionRuleSchema = z.object({
  versionGroups: z.array(Id).min(1),
  residualDamage: z.tuple([z.number().int().positive(), z.number().int().positive()]).optional(),
  specialDamageDealt: z.number().positive().optional(),
  damageTaken: z.number().positive().optional(),
  cooldownMultiplier: z.number().positive().optional(),
  mayFailToAct: z.literal(true).optional(),
  immuneTypes: z.array(Id).min(1).optional(),
}).strict();

/** One entry of `status-conditions.json`. */
export const StatusConditionSchema = z.object({
  id: z.enum(STATUS_CONDITIONS),
  name: Name,
  replaces: z.enum(STATUS_REPLACES),
  rules: z.array(StatusConditionRuleSchema).min(1),
}).strict().refine(
  s => new Set(s.rules.flatMap(r => r.versionGroups)).size === s.rules.reduce((n, r) => n + r.versionGroups.length, 0),
  'a version group appears in one rule only',
);
