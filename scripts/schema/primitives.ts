import { z } from 'zod';
import { ID_PATTERN } from '../ids/toId.ts';
import { SourceIdsSchema } from '../ids/sourceIds.ts';

/** Every reference field holds a bare ID. The field name says which table it points at (spec 5.4). */
export const Id = z.string().regex(ID_PATTERN).refine(v => !/^[0-9-]+$/.test(v), 'an ID is never all digits');
export const Gen = z.number().int().min(1).max(9);
export const Availability = z.enum(['standard', 'past', 'future', 'lgpe', 'unobtainable']);
export const Stat = z.enum(['hp', 'atk', 'def', 'spa', 'spd', 'spe']);
export const Stats = z.object({ hp: z.number().int(), atk: z.number().int(), def: z.number().int(), spa: z.number().int(), spd: z.number().int(), spe: z.number().int() }).strict();
export const Gender = z.enum(['M', 'F']);
export const Name = z.string().min(1);
export const Count = z.number().int().min(0);
export const DescriptionTexts = z.array(z.object({ text: z.string().min(1), versionGroups: z.array(Id).min(1) }).strict()).min(1);

/** Fields every keyed record carries (spec 6.1). */
export const base = {
  id: Id,
  name: Name,
  sourceIds: SourceIdsSchema,
  introducedIn: Gen,
};

export const idType = Id;
export type Id = z.infer<typeof Id>;
