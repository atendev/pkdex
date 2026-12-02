import { z } from 'zod';
import { Id } from './primitives.ts';

export const LEARN_METHODS = ['level-up', 'machine', 'tutor', 'egg', 'reminder', 'form-change', 'train', 'xd-purification', 'zygarde-cube', 'light-ball-egg', 'stadium-surfing-pikachu'] as const;

/** Learn records carry no `machine` on disk. `machines.json` holds it (spec 13.2). */
export const LearnRecordSchema = z.object({
  move: Id,
  method: z.enum(LEARN_METHODS),
  versionGroup: Id,
  level: z.number().int().min(0).optional(),
  order: z.number().int().optional(),
  enhancementLevel: z.number().int().optional(),
}).strict().refine(r => r.level === undefined || r.method === 'level-up', 'level appears on level-up only')
  .refine(r => r.enhancementLevel === undefined || r.level === undefined || r.enhancementLevel > r.level, 'enhancementLevel is above level');

/** `learnsets/{formeId}.json`. Borrowed copies are marked (spec 13.3). */
export const LearnsetFileSchema = z.object({
  forme: Id,
  borrowedFrom: z.array(Id).min(1).optional(),
  learns: z.array(LearnRecordSchema),
}).strict();

/** `machines.json`: version group → move → machine item. */
export const MachinesSchema = z.record(Id, z.record(Id, Id));

export type LearnRecord = z.infer<typeof LearnRecordSchema>;
export type LearnsetFile = z.infer<typeof LearnsetFileSchema>;
