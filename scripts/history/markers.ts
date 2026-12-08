import { z } from 'zod';
import { NOTES, type MissingCode } from '../../src/missing.ts';

export { marker, NOTES } from '../../src/missing.ts';

export const MISSING_CODES = Object.keys(NOTES) as MissingCode[];

/** A missing marker, where the note must be the fixed sentence of its code. */
export const MissingSchema = z.object({ missing: z.enum(['no-source', 'did-not-exist', 'none-in-this-game']), note: z.string().min(1) }).strict()
  .refine(m => m.note === NOTES[m.missing], { message: 'a missing marker carries the fixed note of its code' });

/** A value, or a missing marker where the type lists `T | Missing`. */
export const orMissing = <T extends z.ZodType>(schema: T) => z.union([schema, MissingSchema]);
