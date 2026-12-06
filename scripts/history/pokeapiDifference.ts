import { isDeepStrictEqual } from 'node:util';
import { REFERENCE_GROUPS, type HistoryGroup } from './groups';

/** A PokeAPI change row: the values that held before version group `versionGroup`. `null` means the field did not change there. */
export interface ChangeRow<T> {
  versionGroup: string;
  values: { [K in keyof T]?: T[K] | null };
}

const orderOf = (groups: ReadonlyMap<string, HistoryGroup>, id: string): number => {
  const group = groups.get(id);
  if (!group) throw new Error(`unknown version group "${id}"`);
  return group.order;
};

/** PokeAPI's values at `group`: per field, the first later row with a non-null value, else the current value. */
export function resolveAt<T extends object>(current: T, rows: readonly ChangeRow<T>[], group: string, groups: ReadonlyMap<string, HistoryGroup>): T {
  const at = orderOf(groups, group);
  const later = rows
    .map(row => ({ row, order: orderOf(groups, row.versionGroup) }))
    .filter(r => r.order > at)
    .sort((a, b) => a.order - b.order);
  const result = { ...current };
  for (const field of Object.keys(current) as (keyof T)[]) {
    const hit = later.find(r => r.row.values[field] !== null && r.row.values[field] !== undefined);
    if (hit) result[field] = hit.row.values[field] as T[keyof T];
  }
  return result;
}

/**
 * The fields where PokeAPI's value at `group` differs from its value at the generation's reference group, with the group's value.
 * `read` rewrites both sides first, so two spellings of one value are no difference.
 */
export function differenceFromReference<T extends object, R extends object = T>(
  current: T,
  rows: readonly ChangeRow<T>[],
  group: string,
  groups: ReadonlyMap<string, HistoryGroup>,
  read: (values: T) => R = values => values as unknown as R,
): Partial<R> {
  const generation = groups.get(group)?.generation;
  const reference = generation === undefined ? undefined : REFERENCE_GROUPS[generation];
  if (!reference) throw new Error(`no reference group for version group "${group}"`);
  const here = read(resolveAt(current, rows, group, groups));
  const there = read(resolveAt(current, rows, reference, groups));
  const difference: Partial<R> = {};
  for (const field of Object.keys(here) as (keyof R)[]) {
    if (!isDeepStrictEqual(here[field], there[field])) difference[field] = here[field];
  }
  return difference;
}
