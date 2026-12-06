import { z } from 'zod';

/** `showdown` is the @pkmn id, `pokeapi` the one PokeAPI name the record matched (spec 5.4). */
export const SourceIdsSchema = z.object({ showdown: z.string().min(1).optional(), pokeapi: z.string().min(1).optional() }).strict();
export type SourceIds = z.infer<typeof SourceIdsSchema>;

/** Builds `sourceIds` without writing absent keys. */
export function sourceIds(showdown?: string, pokeapi?: string): SourceIds {
  return { ...(showdown !== undefined ? { showdown } : {}), ...(pokeapi !== undefined ? { pokeapi } : {}) };
}

/** `sourceIds.pokeapi` must be unique across the records of one type, except for the targets of a crosswalk `split`. */
export function checkUniquePokeapiIds(
  type: string,
  records: readonly { id: string; sourceIds: SourceIds }[],
  splitTargets: ReadonlySet<string> = new Set(),
): string[] {
  const owner = new Map<string, string>();
  const errors: string[] = [];
  for (const { id, sourceIds: s } of records) {
    if (s.pokeapi === undefined || splitTargets.has(id)) continue;
    const prev = owner.get(s.pokeapi);
    if (prev !== undefined) errors.push(`${type}: ${prev} and ${id} share sourceIds.pokeapi ${s.pokeapi}`);
    else owner.set(s.pokeapi, id);
  }
  return errors;
}
