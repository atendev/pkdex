import { z } from 'zod';

export const ArceusBagMapSchema = z.object({
  /** Bag item numbers to pkdex item ids. */
  entries: z.array(z.object({ id: z.number().int().positive(), item: z.string().min(1) }).strict()),
  /** Bag item numbers that pkdex has no item for. */
  unmapped: z.array(z.object({ id: z.number().int().positive(), reason: z.string().min(1) }).strict()),
}).strict();

export type ArceusBagMap = z.infer<typeof ArceusBagMapSchema>;

/** The pkdex items on the Legends: Arceus bag lists, and one failure per number or row the join table gets wrong. */
export function arceusBagItems(bag: readonly number[], map: ArceusBagMap, itemIds: ReadonlySet<string>): { items: Set<string>; errors: string[] } {
  const listed = new Set(bag);
  const seen = new Set<number>();
  const items = new Set<string>();
  const errors: string[] = [];
  for (const row of [...map.entries, ...map.unmapped]) {
    if (!listed.has(row.id)) errors.push(`number ${row.id} is not on the bag list`);
    if (seen.has(row.id)) errors.push(`number ${row.id} has two rows`);
    seen.add(row.id);
  }
  for (const { id, item } of map.entries) {
    if (!itemIds.has(item)) errors.push(`number ${id} names "${item}", which is no item record`);
    if (items.has(item)) errors.push(`"${item}" has two numbers`);
    items.add(item);
  }
  for (const id of bag) if (!seen.has(id)) errors.push(`bag list number ${id} has no row`);
  return { items, errors };
}
