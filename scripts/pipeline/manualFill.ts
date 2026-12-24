import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { z } from 'zod';
import { isMissing } from '../../src/missing.ts';
import { buildFormesIndex } from '../build/indexes';
import { HISTORY_OUTPUTS, loadRecordTypes, markersIn } from '../checks/history';
import { resolveFields, type InterfaceDoc } from '../docs/records';
import { hasOverlayPlace, hasSpeciesPlace, type GroupRoster, type Rosters } from '../history/entityGate';
import { typePresentAt } from '../history/typeOverlays';
import { ManualFillTableSchema, type ManualFillEntry } from '../schema/manualFill';
import { OVERLAY_SOURCES, withoutMarker } from '../schema/overlay';
import { PokedexSchema } from '../schema/world';
import type { Finding } from './report';

export type { ManualFillEntry };

export const MANUAL_FILL_FILE = 'tables/manual-fill.json';

/** Top-level values are this group's, so it has no overlay and takes no key of its own (spec 3). */
const SNAPSHOT_GROUP = 'scarlet-violet';

type Obj = Record<string, unknown>;
const isObject = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** The key kinds a fill may name: each record output whose type lists `Missing`. */
const KINDS: Readonly<Record<string, { output: string; record: string; schema: z.ZodType }>> = {
  ...Object.fromEntries(Object.entries(HISTORY_OUTPUTS).map(([output, { kind }]) => [kind, { output, ...OVERLAY_SOURCES[kind as keyof typeof OVERLAY_SOURCES] }])),
  pokedex: { output: 'pokedexes', record: 'Pokedex', schema: PokedexSchema },
};

/** Reads and validates the manual fill file. A missing file holds no entries. */
export async function loadManualFill(file: string): Promise<{ entries: ManualFillEntry[]; errors: string[] }> {
  let json: unknown;
  try {
    json = JSON.parse(await readFile(file, 'utf8'));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { entries: [], errors: [] };
    if (!(err instanceof SyntaxError)) throw err;
    return { entries: [], errors: [`${MANUAL_FILL_FILE}: invalid JSON (${err.message})`] };
  }
  const parsed = ManualFillTableSchema.safeParse(json);
  if (parsed.success) return { entries: parsed.data.entries, errors: [] };
  return { entries: [], errors: parsed.error.issues.map(i => `${MANUAL_FILL_FILE}: ${i.path.join('.') || '(file)'}: ${i.message}`) };
}

/** The outputs whose records ship per-group values: those whose schema accepts `history`. */
export function historyOutputs(): ReadonlySet<string> {
  return new Set(Object.values(KINDS).filter(({ schema }) => schema instanceof z.ZodObject && Object.hasOwn(schema.shape, 'history')).map(k => k.output));
}

interface Fill { entry: ManualFillEntry; path: string[]; group: string | null }

/** The schema of the value at a path of a record, without its marker. `undefined` where the record has no such field. */
function valueSchema(record: z.ZodType, path: readonly string[]): z.ZodType | undefined {
  const bare = (s: z.ZodType): z.ZodType => s instanceof z.ZodOptional ? bare(s.unwrap() as z.ZodType) : withoutMarker(s);
  let schema = record;
  for (const segment of path) {
    if (schema instanceof z.ZodObject && Object.hasOwn(schema.shape, segment)) schema = bare((schema.shape as Record<string, z.ZodType>)[segment]!);
    else if (schema instanceof z.ZodRecord && (schema.keyType as z.ZodType).safeParse(segment).success) schema = bare(schema.valueType as z.ZodType);
    else return undefined;
  }
  return schema;
}

/** `value` with the marker at `path` replaced, or `undefined` when no marker sits there. */
function fillAt(value: unknown, path: readonly string[], fill: unknown): { value: unknown } | undefined {
  if (path.length === 0) return isMissing(value) ? { value: fill } : undefined;
  const [head, ...rest] = path as [string, ...string[]];
  if (!isObject(value) || !Object.hasOwn(value, head)) return undefined;
  const inner = fillAt(value[head], rest, fill);
  return inner && { value: { ...value, [head]: inner.value } };
}

/**
 * Replaces the markers the entries name (spec 3.2), in `data`, then writes the canonical form of the filled fields: a group
 * reads what it read before unless a fill names it, and an overlay field equal to the top level is left out. An output not in
 * `withHistory` ships no per-group values, so its top-level value is every group's. Every record the build writes is final when
 * this runs. An entry that cannot apply is an error finding, and its record is left unchanged. A group-keyed fill that applies is
 * that group's own override, so its field joins the group's `granularity`.
 */
export function applyManualFill(
  data: Map<string, unknown>,
  entries: readonly ManualFillEntry[],
  records: ReadonlyMap<string, InterfaceDoc> = loadRecordTypes(),
  withHistory: ReadonlySet<string> = historyOutputs(),
): Finding[] {
  const findings: Finding[] = [];
  const fail = (key: string, message: string) => findings.push({ severity: 'error', check: 'manual-fill', message: `${MANUAL_FILL_FILE} ${key}: ${message}` });
  const groups = Object.values((data.get('versionGroups') ?? {}) as Record<string, { id: string; generation: number }>);
  const rosters = (data.get('presence') ?? {}) as Rosters;

  const byRecord = new Map<string, { kind: string; id: string; fills: Fill[] }>();
  const rejected = new Set<string>();
  for (const entry of entries) {
    const parts = entry.key.split(':');
    const [kind = '', id = '', dotted = '', group = null] = parts;
    if (parts.length < 3 || parts.length > 4 || parts.includes('')) { fail(entry.key, 'a key must read <kind>:<id>:<fieldPath> or <kind>:<id>:<fieldPath>:<versionGroup>'); continue; }
    if (!Object.hasOwn(KINDS, kind)) { fail(entry.key, `the kind "${kind}" is not one of ${Object.keys(KINDS).join(', ')}`); continue; }
    const at = `${kind}:${id}`;
    const reject = (message: string) => { rejected.add(at); fail(entry.key, message); };
    const path = dotted.split('.');
    if (path[0] === 'history') { reject(`history is not a field to fill: name the field and add :<versionGroup>`); continue; }
    const schema = valueSchema(KINDS[kind]!.schema, path);
    if (!schema) { reject(`the ${kind} type has no field ${dotted}`); continue; }
    const parsed = schema.safeParse(entry.value);
    if (entry.value === null || markersIn(entry.value).length > 0 || !parsed.success || !isDeepStrictEqual(parsed.data, entry.value)) {
      reject(`the value ${JSON.stringify(entry.value)} does not match the type of ${dotted}`);
      continue;
    }
    if (group === SNAPSHOT_GROUP) { reject(`${SNAPSHOT_GROUP} reads the top level, so use the top-level key`); continue; }
    if (group !== null && !groups.some(g => g.id === group)) { reject(`${group} is not a version group`); continue; }
    const held = byRecord.get(at) ?? { kind, id, fills: [] };
    held.fills.push({ entry, path, group });
    byRecord.set(at, held);
  }

  const changed = new Map<string, Map<string, Obj>>();
  const sourced = new Map<string, Set<string>>();
  for (const { kind, id, fills } of byRecord.values()) {
    const { output, record } = KINDS[kind]!;
    const collection = data.get(output);
    const row = (Array.isArray(collection) ? collection : Object.values((collection ?? {}) as Obj)).find(r => isObject(r) && r.id === id) as Obj | undefined;
    if (!row) { for (const f of fills) fail(f.entry.key, `holds no marker: the build has no ${kind} ${id}`); continue; }

    const present = (group: { id: string; generation: number }): boolean => {
      if (output === 'types') return typePresentAt(row as never, group.generation, group.id);
      if (output !== 'species') return hasOverlayPlace(row as never, group.generation, rosters[group.id]?.[output as keyof GroupRoster]);
      const formes = data.get('formes') as Record<string, { id: string; introducedIn?: number }>;
      return hasSpeciesPlace(row as never, (row.formes as string[]).map(f => formes[f]!), group.generation, rosters[group.id]?.formes);
    };

    const fields = resolveFields(records as Map<string, InterfaceDoc>, record);
    const next: Obj = { ...row };
    const history = new Map<string, Obj>(Object.entries((row.history ?? {}) as Record<string, Obj>).map(([vg, overlay]) => [vg, { ...overlay }]));
    const failed = findings.length;
    const groupFills: { group: string; key: string }[] = [];

    for (const name of new Set(fills.map(f => f.path[0]!))) {
      const own = fills.filter(f => f.path[0] === name);
      const applied = new Set<Fill>();
      const apply = (value: unknown, group: string | null): unknown => {
        for (const f of own.filter(f => f.group === group)) {
          const filled = fillAt(value, f.path.slice(1), f.entry.value);
          if (filled) { value = filled.value; applied.add(f); }
        }
        return value;
      };
      const before = row[name];
      const top = apply(before, null);
      if (top !== undefined) next[name] = top;

      const tagged = fields.some(f => f.name === name && f.history);
      const isHistory = tagged && withHistory.has(output);
      if (isHistory) {
        for (const group of groups) {
          if (group.id === SNAPSHOT_GROUP) continue;
          const overlay = history.get(group.id);
          const own = overlay !== undefined && Object.hasOwn(overlay, name);
          if (!own && !present(group)) continue;
          const value = apply(own ? overlay[name] : before, group.id);
          if (value === undefined) continue;
          const target = overlay ?? {};
          if (isDeepStrictEqual(value, top)) delete target[name];
          else target[name] = value;
          history.set(group.id, target);
        }
      }
      for (const f of own) {
        if (applied.has(f)) {
          if (f.group !== null) groupFills.push({ group: f.group, key: `${kind}.${name}` });
          continue;
        }
        const why = tagged ? `the build ships no per-group ${kind} values yet` : `${name} is not a history field`;
        fail(f.entry.key, f.group !== null && !isHistory ? `holds no marker: ${why}, so use the top-level key` : 'holds no marker');
      }
    }
    if (findings.length > failed || rejected.has(`${kind}:${id}`)) continue;
    for (const { group, key } of groupFills) sourced.set(group, (sourced.get(group) ?? new Set()).add(key));

    const order = fields.map(f => f.name);
    const kept = groups.flatMap(({ id: vg }) => {
      const overlay = history.get(vg);
      if (!overlay || Object.keys(overlay).length === 0) return [];
      return [[vg, Object.fromEntries(Object.entries(overlay).sort(([a], [b]) => order.indexOf(a) - order.indexOf(b)))] as const];
    });
    if (kept.length > 0) next.history = Object.fromEntries(kept);
    else delete next.history;
    changed.set(output, (changed.get(output) ?? new Map()).set(id, next));
  }

  for (const group of groups as (typeof groups[number] & { granularity?: Obj })[]) {
    const keys = sourced.get(group.id);
    if (!keys) continue;
    const entries = [...Object.keys(group.granularity ?? {}), ...keys].sort().map(key => [key, 'version-group'] as const);
    changed.set('versionGroups', (changed.get('versionGroups') ?? new Map()).set(group.id, { ...group, granularity: Object.fromEntries(entries) }));
  }

  for (const [output, rows] of changed) {
    const collection = data.get(output);
    const swap = (row: unknown) => (isObject(row) ? rows.get(row.id as string) : undefined) ?? row;
    data.set(output, Array.isArray(collection) ? collection.map(swap) : Object.fromEntries(Object.entries(collection as Obj).map(([key, row]) => [key, swap(row)])));
  }
  if (changed.has('formes') && data.has('formesIndex')) data.set('formesIndex', buildFormesIndex(data.get('formes') as never));
  return findings;
}
