import { z } from 'zod';

/** One hand-filled value (spec 3.2). `key` is `<kind>:<id>:<fieldPath>`, with `:<versionGroup>` for a value of one group. */
export const ManualFillEntrySchema = z.object({
  key: z.string().min(1),
  /** The value that replaces the marker. The build checks it against the type of the field `key` names. */
  value: z.json(),
  /** Where the value came from. */
  source: z.string().trim().min(1),
  /** Date the entry was added, `YYYY-MM-DD`. */
  added: z.iso.date(),
}).strict();

/** `tables/manual-fill.json`. A key may appear once. */
export const ManualFillTableSchema = z.object({ entries: z.array(ManualFillEntrySchema) }).strict()
  .superRefine(({ entries }, ctx) => {
    const seen = new Set<string>();
    entries.forEach(({ key }, index) => {
      if (seen.has(key)) ctx.addIssue({ code: 'custom', path: ['entries', index, 'key'], message: `duplicate key "${key}"` });
      seen.add(key);
    });
  });

export type ManualFillEntry = z.infer<typeof ManualFillEntrySchema>;
