import { z } from 'zod';
import type { Missing, MissingCode } from '../../src/missing.ts';

/** The fixed note for each code. A note gives the cause and never names the game, so equal causes give equal markers (spec 3.1). */
export const NOTES: Readonly<Record<MissingCode, string>> = {
  'no-source': 'No source supplies this value.',
  'did-not-exist': 'The mechanic this value belongs to did not exist in this game.',
  'none-in-this-game': 'This optional value has no data in this game.',
};

export const MISSING_CODES = Object.keys(NOTES) as MissingCode[];

/** The marker for one code, with its fixed note. */
export const marker = (code: MissingCode): Missing => ({ missing: code, note: NOTES[code] });

/** A missing marker, where the note must be the fixed sentence of its code. */
export const MissingSchema = z.object({ missing: z.enum(['no-source', 'did-not-exist', 'none-in-this-game']), note: z.string().min(1) }).strict()
  .refine(m => m.note === NOTES[m.missing], { message: 'a missing marker carries the fixed note of its code' });

/** A value, or a missing marker where the type lists `T | Missing`. */
export const orMissing = <T extends z.ZodType>(schema: T) => z.union([schema, MissingSchema]);
