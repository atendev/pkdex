import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { parseRecords, resolveFields, type FieldDoc, type InterfaceDoc } from '../docs/records.ts';
import { MISSING_CODES, NOTES } from '../history/markers.ts';
import { OVERLAY_MARKER_FIELDS, OVERLAY_MARKER_PLACES } from '../history/mechanicTable.ts';
import { markerPlaces } from '../history/places.ts';
import type { MissingCode } from '../../src/missing.ts';
import { AbilitySchema, MoveSchema, ShadowMoveSchema, TypeSchema } from './moves.ts';
import { ItemSchema } from './item.ts';
import { FormeSchema, SpeciesSchema } from './species.ts';

/** The records that carry `history`: the schema each is derived from, and the record interface whose tags say which fields an overlay may hold. */
export const OVERLAY_SOURCES = {
  species: { record: 'Species', schema: SpeciesSchema },
  forme: { record: 'Forme', schema: FormeSchema },
  move: { record: 'Move', schema: MoveSchema },
  shadowMove: { record: 'ShadowMove', schema: ShadowMoveSchema },
  ability: { record: 'Ability', schema: AbilitySchema },
  type: { record: 'PokemonType', schema: TypeSchema },
  item: { record: 'Item', schema: ItemSchema },
} as const;

export type OverlayEntity = keyof typeof OVERLAY_SOURCES;

/** The scope words a `@mechanic` clause ends in (see `scripts/history/mechanicTable.ts`). */
const governorScopes = (mechanic: string | undefined): ReadonlySet<string> =>
  new Set((mechanic ?? '').split(';').map(clause => clause.trim().split(/\s+/)[1]).filter((scope): scope is string => scope !== undefined));

/** A marker restricted to the codes a place may hold, with the fixed note of each code (spec 3.1). */
const markerOf = (codes: readonly MissingCode[]) =>
  z.object({ missing: z.enum(codes as [MissingCode, ...MissingCode[]]), note: z.string().min(1) }).strict()
    .refine(m => m.note === NOTES[m.missing], { message: 'a missing marker carries the fixed note of its code' });

/**
 * The codes a marker may hold at a place (spec 12.1): `no-source` anywhere the type lists `Missing`,
 * `did-not-exist` where a whole-field governor covers the whole field or a part governor covers a part,
 * and `none-in-this-game` on an optional field as a whole.
 */
export function placeCodes(doc: Pick<FieldDoc, 'optional' | 'mechanic'>, whole: boolean): MissingCode[] {
  const scopes = governorScopes(doc.mechanic);
  return MISSING_CODES.filter(code => {
    if (code === 'no-source') return true;
    if (code === 'did-not-exist') return scopes.has(whole ? 'field' : 'part');
    return whole && doc.optional;
  });
}

type Zod = z.ZodType;

/** The members of a union without its missing marker, so a derived place carries one restricted marker and no other. */
export function withoutMarker(schema: Zod): Zod {
  if (!(schema instanceof z.ZodUnion)) return schema;
  const rest = (schema.options as Zod[]).filter(option => !isMarkerSchema(option));
  return rest.length === 1 ? rest[0]! : rest.length === (schema.options as Zod[]).length ? schema : z.union(rest as [Zod, Zod, ...Zod[]]);
}

/** True for a schema that parses a missing marker: an object with a `missing` key. */
const isMarkerSchema = (schema: Zod): boolean => schema instanceof z.ZodObject && 'missing' in (schema.shape as Record<string, unknown>);

/** Adds a marker at `path` below `schema` (`*` is every key of a record or index of an array). Throws where the schema has no such place. */
function place(schema: Zod, path: readonly string[], marker: Zod, at: string): Zod {
  if (schema instanceof z.ZodOptional) return place(schema.unwrap() as Zod, path, marker, at).optional();
  if (path.length === 0) return z.union([withoutMarker(schema), marker]);
  const [head, ...rest] = path as [string, ...string[]];
  if (schema instanceof z.ZodObject) {
    const shape = schema.shape as Record<string, Zod>;
    if (!Object.hasOwn(shape, head)) throw new Error(`${at}: the type lists Missing at "${head}", and the schema has no such key`);
    return z.object({ ...shape, [head]: place(shape[head]!, rest, marker, at) }).strict();
  }
  if (schema instanceof z.ZodRecord && head === '*') return z.record(schema.keyType as z.ZodType<string>, place(schema.valueType as Zod, rest, marker, at));
  if (schema instanceof z.ZodArray && head === '*') return z.array(place(schema.element as Zod, rest, marker, at));
  throw new Error(`${at}: the type lists Missing at "${head}", and the schema cannot hold a marker there`);
}

/**
 * The strict overlay schema of one record (spec 12.1): each `@history` field is optional and takes a value, or a marker at the places
 * the record type lists `Missing`. A marker holds only the codes its place allows. An overlay may hold no other field. A `@history` tag
 * on a field the schema lacks throws.
 */
export function deriveOverlaySchema(record: string, schema: Zod, records: ReadonlyMap<string, InterfaceDoc>): z.ZodObject {
  const shape = (schema as unknown as z.ZodObject).shape as Record<string, Zod> | undefined;
  if (!shape) throw new Error(`${record}: the schema is not an object`);
  const out: Record<string, Zod> = {};
  for (const doc of resolveFields(records as Map<string, InterfaceDoc>, record)) {
    if (!doc.history) continue;
    const at = `${record}.${doc.name}`;
    if (!Object.hasOwn(shape, doc.name)) throw new Error(`${at} carries @history, and the record schema has no such field`);
    const places = markerPlaces(doc.type);
    let field = shape[doc.name]!;
    if (field instanceof z.ZodOptional) field = field.unwrap() as Zod;
    // Nested places go first: the whole-field marker wraps the field in a union, and `place` does not descend into one.
    const overlayOnly = [...OVERLAY_MARKER_PLACES].filter(p => p.startsWith(`${at}.`)).map(p => p.slice(at.length + 1));
    for (const key of [...new Set([...places.keys, ...overlayOnly])].sort()) field = place(field, key.split('.'), markerOf(placeCodes(doc, false)), `${at}.${key}`);
    if (places.whole || OVERLAY_MARKER_FIELDS.has(at)) field = place(field, [], markerOf(placeCodes(doc, true)), at);
    out[doc.name] = field.optional();
  }
  return z.object(out).strict();
}

let derived: Record<OverlayEntity, z.ZodObject> | undefined;

/** The derived overlay schema of every record with history, built once from `src/records.ts`. */
export function overlaySchemas(records?: ReadonlyMap<string, InterfaceDoc>): Record<OverlayEntity, z.ZodObject> {
  if (!records && derived) return derived;
  const all = records ?? parseRecords(fileURLToPath(new URL('../../src/records.ts', import.meta.url)));
  const out = {} as Record<OverlayEntity, z.ZodObject>;
  for (const [name, source] of Object.entries(OVERLAY_SOURCES)) out[name as OverlayEntity] = deriveOverlaySchema(source.record, source.schema, all);
  if (!records) derived = out;
  return out;
}
