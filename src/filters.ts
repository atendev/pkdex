import { badArgument } from './errors.js';
import { isMissing, type Missing } from './missing.js';
import type { NonEmptyArray } from './records.js';

/** The values a filter can name: a missing marker is not one, so it matches only `{ not }`. */
type Plain<V> = Exclude<NonNullable<V>, Missing>;
type Scalar<V> = V extends readonly (infer E)[] ? E : V;
type Numeric<V> = [Extract<NonNullable<V>, number>] extends [never] ? never : { min?: number; max?: number };
type AllOf<V> = V extends readonly (infer E)[] ? { all: NonEmptyArray<E> } : never;

/** One field's filter: a value (equals, or contains for an array field), a non-empty array (any of), `{ not }`, `{ all }` or `{ min, max }`. */
export type FieldFilter<V> =
  | Scalar<Plain<V>>
  | NonEmptyArray<Scalar<Plain<V>>>
  | { not: Scalar<Plain<V>> | NonEmptyArray<Scalar<Plain<V>>> }
  | AllOf<Plain<V>>
  | Numeric<V>;

/** Fields an index row carries that no filter takes: the head and the forme appearances kept for `bySource`. */
type RowHead = 'id' | 'name' | 'sourceIds' | 'appearances';

/** The filter an index row accepts: every field except the head and lookup-only fields, combined with AND. */
export type Filter<Row> = { [K in Exclude<keyof Row, RowHead>]?: FieldFilter<Row[K]> };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function values(field: unknown): unknown[] {
  return Array.isArray(field) ? field : field === undefined ? [] : [field];
}

function matchesAny(field: unknown, wanted: readonly unknown[]): boolean {
  return values(field).some(v => wanted.includes(v));
}

function checkRange(name: string, spec: Record<string, unknown>): void {
  for (const k of Object.keys(spec)) if (k !== 'min' && k !== 'max') throw badArgument(`filter "${name}": unknown key "${k}"`);
  for (const k of ['min', 'max'] as const) if (spec[k] !== undefined && typeof spec[k] !== 'number') throw badArgument(`filter "${name}": ${k} must be a number`);
  if (typeof spec.min === 'number' && typeof spec.max === 'number' && spec.min > spec.max) throw badArgument(`filter "${name}": min is above max`);
}

/** Throws `bad-argument` for an unknown field or a malformed spec. Run before any row is tested. */
export function validateFilter(filter: unknown, fields: ReadonlySet<string>): void {
  if (filter === undefined) return;
  if (!isObject(filter)) throw badArgument('a filter must be an object');
  for (const [name, spec] of Object.entries(filter)) {
    if (!fields.has(name)) throw badArgument(`unknown filter field "${name}"`);
    if (spec === undefined) continue;
    if (isObject(spec)) {
      const keys = Object.keys(spec);
      if (keys.length === 0) throw badArgument(`filter "${name}" is an empty object`);
      if ('not' in spec) {
        if (keys.length > 1) throw badArgument(`filter "${name}": "not" stands alone`);
      } else if ('all' in spec) {
        if (keys.length > 1 || !Array.isArray(spec.all)) throw badArgument(`filter "${name}": "all" takes an array and stands alone`);
      } else checkRange(name, spec);
    }
  }
}

function matchField(field: unknown, spec: unknown): boolean {
  if (isMissing(field)) return isObject(spec) && 'not' in spec && !(Array.isArray(spec.not) && spec.not.length === 0);
  if (Array.isArray(spec)) return matchesAny(field, spec);
  if (isObject(spec)) {
    if ('not' in spec) return Array.isArray(spec.not) && spec.not.length === 0 ? false : !matchField(field, spec.not);
    if ('all' in spec) {
      const have = values(field);
      const need = spec.all as unknown[];
      return need.length > 0 && need.every(v => have.includes(v));
    }
    if (typeof field !== 'number') return false;
    const { min, max } = spec as { min?: number; max?: number };
    return (min === undefined || field >= min) && (max === undefined || field <= max);
  }
  return matchesAny(field, [spec]);
}

/** AND over fields. A field that is absent on the row matches nothing except `{ not }`. */
export function matchesFilter(row: Record<string, unknown>, filter: Record<string, unknown> | undefined): boolean {
  if (filter === undefined) return true;
  for (const [name, spec] of Object.entries(filter)) {
    if (spec === undefined) continue;
    if (!matchField(row[name], spec)) return false;
  }
  return true;
}
