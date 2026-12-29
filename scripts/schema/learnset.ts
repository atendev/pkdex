import { z } from 'zod';
import { Id } from './primitives.ts';

export const LEARN_METHODS = ['level-up', 'machine', 'tutor', 'egg', 'reminder', 'form-change', 'train', 'xd-purification', 'zygarde-cube', 'light-ball-egg', 'stadium-surfing-pikachu', 'dream-world', 'pokewalker', 'alpha'] as const;

/** Display names for `learn-methods.json`. */
export const LEARN_METHOD_NAMES: Readonly<Record<(typeof LEARN_METHODS)[number], string>> = {
  'level-up': 'Level up',
  machine: 'Machine',
  tutor: 'Tutor',
  egg: 'Egg',
  reminder: 'Move Reminder',
  'form-change': 'Form change',
  train: 'Training',
  'xd-purification': 'XD purification',
  'zygarde-cube': 'Zygarde Cube',
  'light-ball-egg': 'Light Ball egg',
  'stadium-surfing-pikachu': 'Stadium Surfing Pikachu',
  'dream-world': 'Dream World',
  pokewalker: 'Pokéwalker',
  alpha: 'Alpha',
};

/** One entry of `learn-methods.json`. */
export const LearnMethodSchema = z.object({ id: z.enum(LEARN_METHODS), name: z.string().min(1) }).strict();

/** The only version groups with `enhancementLevel`: mastery in Legends: Arceus, the plus version in Legends: Z-A (spec 6.4). */
export const ENHANCEMENT_VERSION_GROUPS = ['legends-arceus', 'legends-za'] as const;

/** The logical learn record. `machine` is not stored: `machines.json` holds it once per (version group, move) (spec 13.2). */
export const LearnRecordSchema = z.object({
  move: Id,
  method: z.enum(LEARN_METHODS),
  versionGroup: Id,
  level: z.number().int().min(0).optional(),
  order: z.number().int().optional(),
  enhancementLevel: z.number().int().optional(),
}).strict().refine(r => r.level === undefined || r.method === 'level-up', 'level appears on level-up only')
  .refine(r => r.enhancementLevel === undefined || r.level === undefined || r.enhancementLevel > r.level, 'enhancementLevel is above level');

/**
 * One move in `learnsets/{formeId}.json`: a bare move ID when level, order and enhancement level are all absent,
 * otherwise `[moveId, level|null, order|null, enhancementLevel?]` (spec 13.3). `level` exists on level-up records only,
 * so a later position of any other record is `null`.
 */
export const LearnEntrySchema = z.union([
  Id,
  z.tuple([Id, z.number().int().min(0).nullable(), z.number().int().nullable()]),
  z.tuple([Id, z.number().int().min(0).nullable(), z.number().int().nullable(), z.number().int()]),
]);

/** `learnsets/{formeId}.json`. Borrowed groups are marked copies under `versionGroups`, named in `borrowedFrom` (spec 13.3). */
export const LearnsetFileSchema = z.object({
  versionGroups: z.record(Id, z.partialRecord(z.enum(LEARN_METHODS), z.array(LearnEntrySchema).min(1))),
  borrowedFrom: z.record(Id, z.array(Id).min(1)).optional(),
}).strict();

/** `machines.json`: version group → move → machine item. */
export const MachinesSchema = z.record(Id, z.record(Id, Id));

export type LearnRecord = z.infer<typeof LearnRecordSchema>;
export type LearnEntry = z.infer<typeof LearnEntrySchema>;
export type LearnsetFile = z.infer<typeof LearnsetFileSchema>;

/** A learnset file read back into logical records, for the integrity pass. `borrowedFrom` is every source named in any group. */
export interface LearnsetRecords {
  forme: string;
  borrowedFrom?: readonly string[];
  learns: readonly LearnRecord[];
}

export function encodeLearnEntry(r: Pick<LearnRecord, 'move' | 'level' | 'order' | 'enhancementLevel'>): LearnEntry {
  if (r.level === undefined && r.order === undefined && r.enhancementLevel === undefined) return r.move;
  const head = [r.move, r.level ?? null, r.order ?? null] as const;
  return r.enhancementLevel === undefined ? [...head] : [...head, r.enhancementLevel];
}

export function decodeLearnEntry(entry: LearnEntry, method: LearnRecord['method'], versionGroup: string): LearnRecord {
  if (typeof entry === 'string') return { move: entry, method, versionGroup };
  const [move, level, order, enhancementLevel] = entry;
  return {
    move, method, versionGroup,
    ...(level !== null ? { level } : {}),
    ...(order !== null ? { order } : {}),
    ...(enhancementLevel !== undefined ? { enhancementLevel } : {}),
  };
}

export function decodeLearnsetFile(forme: string, file: LearnsetFile): LearnsetRecords {
  const learns: LearnRecord[] = [];
  for (const [vg, methods] of Object.entries(file.versionGroups)) {
    for (const [method, entries] of Object.entries(methods)) {
      for (const e of entries) learns.push(decodeLearnEntry(e, method as LearnRecord['method'], vg));
    }
  }
  const borrowed = [...new Set(Object.values(file.borrowedFrom ?? {}).flat())];
  return { forme, ...(borrowed.length ? { borrowedFrom: borrowed } : {}), learns };
}
