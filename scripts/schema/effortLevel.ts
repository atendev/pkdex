import { z } from 'zod';
import { Id, Name } from './primitives.ts';

export const EFFORT_LEVEL_SETS = ['legends-arceus'] as const;

/** Display names for `effort-levels.json`. */
export const EFFORT_LEVEL_SET_NAMES: Readonly<Record<(typeof EFFORT_LEVEL_SETS)[number], string>> = { 'legends-arceus': 'Legends: Arceus effort levels' };

/**
 * The effort level rules of Legends: Arceus. `initial` is sorted from the highest IV band down and ends at `minIv: 0`; `grit` is the levels each item can be used at (a use adds one level), from level 0 with no gap, each item
 * starting one level above the one before and the last ending one below the highest level; `multiplier` holds one entry per level from 0.
 */
export const EffortLevelRulesSchema = z.object({
  id: z.enum(EFFORT_LEVEL_SETS),
  name: Name,
  versionGroups: z.array(Id).min(1),
  initial: z.array(z.object({ minIv: z.number().int().min(0).max(31), level: z.number().int().min(0).max(10) }).strict()).min(1),
  grit: z.array(z.object({ item: Id, minLevel: z.number().int().min(0).max(10), maxLevel: z.number().int().min(0).max(10) }).strict()).min(1),
  multiplier: z.array(z.number().int().min(0)).min(2),
}).strict().superRefine((s, ctx) => {
  const bad = (message: string) => ctx.addIssue({ code: 'custom', message });
  s.initial.forEach((band, i) => {
    if (i === 0 && band.minIv > 31) bad('the first IV band starts above 31');
    if (i > 0 && band.minIv >= s.initial[i - 1]!.minIv) bad('the IV bands do not fall');
    if (i > 0 && band.level >= s.initial[i - 1]!.level) bad('the starting levels do not fall with the IV');
    if (band.level >= s.multiplier.length) bad(`starting level ${band.level} has no multiplier`);
  });
  if (s.initial[s.initial.length - 1]!.minIv !== 0) bad('the IV bands do not reach IV 0');
  s.grit.forEach((band, i) => {
    if (band.minLevel > band.maxLevel) bad(`${band.item} starts above its last level`);
    if (band.minLevel !== (i === 0 ? 0 : s.grit[i - 1]!.maxLevel + 1)) bad(`${band.item} does not start one level above the item before it`);
  });
  if (s.grit[s.grit.length - 1]!.maxLevel !== s.multiplier.length - 2) bad('the Grit items do not end one level below the highest level, where the last use reaches it');
});
