import { isDeepStrictEqual } from 'node:util';
import { applyOverlay, type History } from '../../src/overlay.ts';
import { isMissing } from '../../src/missing.ts';
import { parseRecords, resolveFields, type InterfaceDoc } from '../docs/records';
import { MECHANIC_TABLE, PRESENCE_GOVERNORS } from '../history/mechanicTable';
import type { ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';

type Obj = Record<string, unknown>;
const isObject = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const rows = (value: unknown): unknown[] => Array.isArray(value) ? value : value instanceof Map ? [...value.values()] : isObject(value) ? Object.values(value) : [];
const error = (check: string, message: string): Finding => ({ severity: 'error', check, message });

/** Output name to its record interface and its `history-conflicts.json` kind. */
export const HISTORY_OUTPUTS: Readonly<Record<string, { record: string; kind: string }>> = {
  species: { record: 'Species', kind: 'species' },
  formes: { record: 'Forme', kind: 'forme' },
  moves: { record: 'Move', kind: 'move' },
  abilities: { record: 'Ability', kind: 'ability' },
  items: { record: 'Item', kind: 'item' },
  types: { record: 'PokemonType', kind: 'type' },
};

const ROSTER_KIND: Readonly<Record<string, string>> = { formes: 'formes', moves: 'moves', abilities: 'abilities', items: 'items' };

let recordTypes: Map<string, InterfaceDoc> | undefined;
/** The record interfaces of `src/records.ts`, parsed once. The tags and the `Missing` places are read from them. */
export const loadRecordTypes = (): Map<string, InterfaceDoc> => recordTypes ??= parseRecords(new URL('../../src/records.ts', import.meta.url).pathname);

/** `history:keys`: every key of a record's `history` is a version group ID the build writes. */
export function checkHistoryKeys(data: ReadonlyMap<string, unknown>): Finding[] {
  const groups = new Set(rows(data.get('versionGroups')).flatMap(g => isObject(g) && typeof g.id === 'string' ? [g.id] : []));
  const findings: Finding[] = [];
  for (const [output, value] of data) {
    for (const row of rows(value)) {
      if (!isObject(row) || !isObject(row.history)) continue;
      for (const key of Object.keys(row.history)) {
        if (!groups.has(key)) findings.push(error('history:keys', `${output} "${String(row.id)}": history key "${key}" is not a version group`));
      }
    }
  }
  return findings;
}

/** The text of a type split on its top-level `|`. */
function unionMembers(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if ('<({['.includes(c)) depth++;
    else if ('>)}]'.includes(c)) depth--;
    else if (c === '|' && depth === 0) { out.push(text.slice(start, i).trim()); start = i + 1; }
  }
  out.push(text.slice(start).trim());
  return out;
}

export interface MarkerPlaces {
  /** The whole field may be a marker. */
  whole: boolean;
  /** Keys one level down that may be a marker. `*` means every key of a record type. */
  keys: ReadonlySet<string>;
}

/** Where a field's declared type lists `Missing` (spec 3.1, 12.1): the whole field, or keys of one nested level. */
export function markerPlaces(type: string): MarkerPlaces {
  const members = unionMembers(type);
  const whole = members.includes('Missing');
  const keys = new Set<string>();
  for (const member of members) {
    if (/^Record<[^,]+,.*\bMissing\b.*>$/.test(member)) keys.add('*');
    for (const m of member.matchAll(/([A-Za-z0-9_]+)\??:\s*[^;,}]*\bMissing\b/g)) keys.add(m[1]!);
  }
  return { whole, keys };
}

/** `history:tags`: every `@history` field carries `@mechanic`, and the tag matches the 017 table (spec Appendix A rows 3 and 4). */
export function checkHistoryTags(records: ReadonlyMap<string, InterfaceDoc>, table: Readonly<Record<string, string>> = MECHANIC_TABLE): Finding[] {
  const out: Finding[] = [];
  for (const name of [...records.keys()].sort()) {
    for (const field of records.get(name)!.fields) {
      const at = `${name}.${field.name}`;
      if (!field.history) {
        if (field.mechanic) out.push(error('history:tags', `${at} carries @mechanic but not @history`));
        continue;
      }
      if (!field.mechanic) { out.push(error('history:tags', `${at} is a history field and lacks the @mechanic tag`)); continue; }
      const row = table[at];
      if (row === undefined) out.push(error('history:tags', `${at} is a history field with no row in the 017 mapping table`));
      else if (row !== field.mechanic) out.push(error('history:tags', `${at} carries @mechanic "${field.mechanic}", and the 017 table says "${row}"`));
    }
  }
  return out;
}

/** One resolved (record, group) view. `vg` is `null` for the snapshot. */
export interface View { output: string; kind: string; id: string; vg: string | null; view: Obj }

/**
 * A per-field check over resolved views. `snapshot-only` hooks see the snapshot, `per-view` hooks see the snapshot
 * and every group with an overlay. A hook that declares neither fails the build (spec 12.1).
 */
export interface ViewHook {
  id: string;
  scope: 'snapshot-only' | 'per-view' | undefined;
  run(view: View, context: HistoryContext): Finding[];
}

export interface HistoryContext {
  records: ReadonlyMap<string, InterfaceDoc>;
}

/** The fields of an interface in record order. */
const fieldsOf = (records: ReadonlyMap<string, InterfaceDoc>, name: string) => records.has(name) ? resolveFields(records as Map<string, InterfaceDoc>, name) : [];

/** A marker found anywhere under a value, as a dotted path below it. */
function markersIn(value: unknown, path: string[] = []): string[][] {
  if (isMissing(value)) return [path];
  if (Array.isArray(value)) return value.flatMap((v, i) => markersIn(v, [...path, String(i)]));
  if (isObject(value)) return Object.entries(value).flatMap(([k, v]) => markersIn(v, [...path, k]));
  return [];
}

/** `history:markers`: a marker sits only where the field's type lists `Missing` (spec 12.1, 12.3 check 2). Per-view. */
export const markerHook: ViewHook = {
  id: 'history:markers',
  scope: 'per-view',
  run({ output, id, vg, view }, { records }) {
    const info = HISTORY_OUTPUTS[output];
    if (!info) return [];
    const fields = new Map(fieldsOf(records, info.record).map(f => [f.name, f]));
    const out: Finding[] = [];
    for (const [name, value] of Object.entries(view)) {
      if (name === 'history') continue;
      const places = markerPlaces(fields.get(name)?.type ?? '');
      for (const path of markersIn(value)) {
        const ok = path.length === 0 ? places.whole : path.length === 1 && (places.keys.has('*') || places.keys.has(path[0]!));
        if (!ok) out.push(error('history:markers', `${output} "${id}"${vg ? ` in ${vg}` : ''}: a missing marker sits at ${[name, ...path].join('.')}, and the type does not list Missing there`));
      }
    }
    return out;
  },
};

export const VIEW_HOOKS: readonly ViewHook[] = [markerHook];

/** Resolves each (record, group) once and shares it with every hook. */
export function runViewHooks(data: ReadonlyMap<string, unknown>, hooks: readonly ViewHook[], context: HistoryContext): Finding[] {
  const out: Finding[] = [];
  for (const hook of hooks) {
    if (hook.scope !== 'snapshot-only' && hook.scope !== 'per-view') out.push(error('history:hooks', `hook ${hook.id} declares neither snapshot-only nor per-view`));
  }
  const valid = hooks.filter(h => h.scope === 'snapshot-only' || h.scope === 'per-view');
  for (const [output, info] of Object.entries(HISTORY_OUTPUTS)) {
    for (const row of rows(data.get(output))) {
      if (!isObject(row) || typeof row.id !== 'string') continue;
      const snapshot = applyOverlay(row as { history?: History }, '') as Obj;
      const views: View[] = [{ output, kind: info.kind, id: row.id, vg: null, view: snapshot }];
      if (isObject(row.history)) {
        for (const vg of Object.keys(row.history)) views.push({ output, kind: info.kind, id: row.id, vg, view: applyOverlay(row as { history?: History }, vg) as Obj });
      }
      for (const v of views) {
        for (const hook of valid) if (hook.scope === 'per-view' || v.vg === null) out.push(...hook.run(v, context));
      }
    }
  }
  return out;
}

export interface OverlayInput {
  data: ReadonlyMap<string, unknown>;
  records: ReadonlyMap<string, InterfaceDoc>;
  /** `exceptions/history-conflicts.json`. Excuses an overlay for an entity absent in its group. */
  conflicts?: ExceptionSet;
}

const typePresent = (type: Obj, generation: number) =>
  generation >= (typeof type.introducedIn === 'number' ? type.introducedIn : 0) && generation <= (typeof type.lastGeneration === 'number' ? type.lastGeneration : Infinity);

/**
 * `history:canonical`, `history:order`, `history:overlay-reference` and `history:governor` (spec 12.1, Appendix A rows 1 and 2).
 * An overlay may not be empty or equal the snapshot, keys follow `version-groups.json` order and fields follow record order,
 * an overlay's entity is present or unknown in its group, and a governing entity is never `unknown`.
 */
export function checkOverlays({ data, records, conflicts }: OverlayInput): Finding[] {
  const out: Finding[] = [];
  const groups = rows(data.get('versionGroups')).filter(isObject).map(g => ({ id: String(g.id), generation: Number(g.generation) }));
  const order = groups.map(g => g.id);
  const generation = new Map(groups.map(g => [g.id, g.generation]));
  const rosters = isObject(data.get('presence')) ? data.get('presence') as Record<string, Record<string, { present?: string[]; unknown?: string[] }>> : {};
  const types = new Map(rows(data.get('types')).filter(isObject).map(t => [String(t.id), t]));

  for (const [output, info] of Object.entries(HISTORY_OUTPUTS)) {
    const fieldOrder = fieldsOf(records, info.record).map(f => f.name);
    for (const row of rows(data.get(output))) {
      if (!isObject(row) || typeof row.id !== 'string' || row.history === undefined) continue;
      const id = row.id;
      const at = `${output} "${id}"`;
      if (!isObject(row.history) || Object.keys(row.history).length === 0) { out.push(error('history:canonical', `${at}: an empty history must be omitted`)); continue; }
      const keys = Object.keys(row.history);
      const known = keys.filter(k => order.includes(k));
      if (known.some((k, i) => i > 0 && order.indexOf(known[i - 1]!) > order.indexOf(k))) out.push(error('history:order', `${at}: history keys are not in version-groups.json order`));
      for (const [vg, overlay] of Object.entries(row.history)) {
        if (!isObject(overlay) || Object.keys(overlay).length === 0) { out.push(error('history:canonical', `${at} in ${vg}: an empty overlay must be omitted`)); continue; }
        const names = Object.keys(overlay);
        const positions = names.map(n => fieldOrder.indexOf(n));
        if (positions.some((p, i) => i > 0 && p >= 0 && positions[i - 1]! > p)) out.push(error('history:order', `${at} in ${vg}: overlay fields are not in record order`));
        for (const [name, value] of Object.entries(overlay)) {
          if (Object.hasOwn(row, name) && isDeepStrictEqual(value, row[name])) out.push(error('history:canonical', `${at} in ${vg}: ${name} equals the snapshot value, so the overlay must omit it`));
          const tagged = fieldsOf(records, info.record).find(f => f.name === name);
          if (!tagged?.history) out.push(error('history:tags', `${at} in ${vg}: overlay field ${name} lacks the @history tag`));
        }
        const gen = generation.get(vg);
        const excused = (field: string) => conflicts?.allows(`${info.kind}:${id}:${field}:${vg}`) ?? false;
        if (gen !== undefined && !excused('presence')) {
          const kind = ROSTER_KIND[output];
          const roster = kind ? rosters[vg]?.[kind] : undefined;
          if (output === 'types' ? !typePresent(row, gen) : kind && roster && !roster.present?.includes(id) && !roster.unknown?.includes(id)) {
            out.push(error('history:overlay-reference', `${at} has an overlay in ${vg}, where it is absent`));
          }
        }
        if (gen !== undefined) {
          const named: string[] = [];
          if (isObject(overlay.damageTaken)) named.push(...Object.keys(overlay.damageTaken));
          if (typeof overlay.type === 'string') named.push(overlay.type);
          if (Array.isArray(overlay.types)) named.push(...overlay.types.filter((t): t is string => typeof t === 'string'));
          for (const t of named) {
            const target = types.get(t);
            if (!target && !conflicts?.allows(`${info.kind}:${id}:${name(overlay, t)}:${vg}`)) out.push(error('history:overlay-reference', `${at} in ${vg} names type "${t}", which does not exist`));
            else if (target && !typePresent(target, gen) && !conflicts?.allows(`${info.kind}:${id}:${name(overlay, t)}:${vg}`)) out.push(error('history:overlay-reference', `${at} in ${vg} names type "${t}", which is absent there`));
          }
        }
      }
    }
  }
  // An `unknown` governor leaves the field it governs unwritable either way.
  for (const [field, governor] of Object.entries(PRESENCE_GOVERNORS)) {
    const record = field.split('.')[0]!;
    if (!Object.values(HISTORY_OUTPUTS).some(o => o.record === record) || !fieldsOf(records, record).some(f => f.name === field.split('.')[1] && f.history)) continue;
    for (const [vg, roster] of Object.entries(rosters)) {
      if (roster[governor.kind]?.unknown?.includes(governor.id)) out.push(error('history:governor', `${field} is governed by ${governor.id}, which is unknown in ${vg}`));
    }
  }
  // Roster IDs sort by code point (spec 12.1).
  for (const [vg, roster] of Object.entries(rosters)) {
    for (const [kind, list] of Object.entries(roster)) {
      for (const bucket of ['present', 'unobtainable', 'unknown'] as const) {
        const ids = (list as Record<string, string[] | undefined>)[bucket];
        if (ids && ids.some((x, i) => i > 0 && ids[i - 1]! > x)) out.push(error('history:order', `presence ${vg} ${kind}.${bucket} is not sorted by code point`));
      }
    }
  }
  return out;
}

const name = (overlay: Obj, type: string): string => isObject(overlay.damageTaken) && type in overlay.damageTaken ? `damageTaken.${type}` : 'type';

/** All history checks over the build's in-memory model. */
export function checkHistory(data: ReadonlyMap<string, unknown>, conflicts?: ExceptionSet, records: ReadonlyMap<string, InterfaceDoc> = loadRecordTypes()): Finding[] {
  return [
    ...checkHistoryKeys(data),
    ...checkHistoryTags(records),
    ...checkOverlays({ data, records, conflicts }),
    ...runViewHooks(data, VIEW_HOOKS, { records }),
  ];
}

/** The `history.<kind>` counts the shrink check reads: overlays written per record kind (spec 12.4). A kind with none is left out. */
export function historyCounts(data: ReadonlyMap<string, unknown>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [output, info] of Object.entries(HISTORY_OUTPUTS)) {
    const n = rows(data.get(output)).reduce<number>((sum, row) => sum + (isObject(row) && isObject(row.history) ? Object.keys(row.history).length : 0), 0);
    if (n > 0) out[`history.${info.kind}`] = n;
  }
  return out;
}
