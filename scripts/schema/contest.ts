import { z } from 'zod';
import { Id, Name } from './primitives.ts';

export const CONTEST_TYPES = ['cool', 'beauty', 'cute', 'smart', 'tough'] as const;
const EffectNumber = z.number().int().positive();
const Hearts = z.number().int().nonnegative();

const ContestBlockSchema = z.object({
  type: z.enum(CONTEST_TYPES),
  effect: EffectNumber,
  combosInto: z.array(Id).min(1).optional(),
}).strict();

export const MoveContestsSchema = z.object({
  contest: ContestBlockSchema.optional(),
  superContest: ContestBlockSchema.optional(),
  contestSpectacular: ContestBlockSchema.optional(),
  superContestShow: z.object({ effect: EffectNumber, hype: z.number().int().min(1).max(3).optional() }).strict().optional(),
}).strict();

const SystemSchema = z.object({ versionGroups: z.array(Id).min(1) }).strict();
const byNumber = <T extends z.ZodType>(value: T) => z.record(z.string().regex(/^[1-9][0-9]*$/), value);

/** `contests.json`. */
export const ContestsSchema = z.object({
  systems: z.object({ contest: SystemSchema, superContest: SystemSchema, contestSpectacular: SystemSchema, superContestShow: SystemSchema }).strict(),
  types: z.record(z.enum(CONTEST_TYPES), z.object({ name: Name, flavor: z.string().min(1), color: z.string().min(1), spectacularName: Name.optional() }).strict()),
  contestEffects: byNumber(z.object({ appeal: Hearts, jam: Hearts, text: z.string().min(1), effect: z.string().min(1) }).strict()),
  superContestEffects: byNumber(z.object({ appeal: Hearts, text: z.string().min(1) }).strict()),
  contestSpectacularEffects: byNumber(z.object({ appeal: Hearts, jam: Hearts, text: z.string().min(1) }).strict()),
  superContestShowEffects: byNumber(z.object({
    kind: z.enum(['none', 'notes-not-judged', 'groove-held', 'dance-points-up', 'hype-up', 'hype-from-groove']),
    label: z.string().min(1),
    seconds: z.number().int().positive().optional(),
    percent: z.number().int().positive().optional(),
    hypeBonus: z.number().int().positive().optional(),
    groove: z.enum(['positive', 'negative']).optional(),
    baseHype: z.number().int().positive().optional(),
  }).strict()),
}).strict();
