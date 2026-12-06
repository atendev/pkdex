import { isDeepStrictEqual } from 'node:util';
import { applyOverlay, type History } from '../../src/overlay.ts';
import { isMissing, type Missing } from '../../src/missing.ts';
import { parseRecords, resolveFields, type InterfaceDoc } from '../docs/records';
import { NON_ATTACKING_TYPES } from '../history/chart';
import { MECHANIC_TABLE, PRESENCE_GOVERNORS } from '../history/mechanicTable';
import { NOTES } from '../history/markers';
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

/** The text of a type split on its top-level separators. */
function splitTop(text: string, separators: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if ('<({['.includes(c)) depth++;
    else if ('>)}]'.includes(c)) depth--;
    else if (separators.includes(c) && depth === 0) { out.push(text.slice(start, i).trim()); start = i + 1; }
  }
  out.push(text.slice(start).trim());
  return out.filter(part => part !== '');
}

export interface MarkerPlaces {
  /** The whole field may be a marker. */
  whole: boolean;
  /** Dotted paths below the field that may be a marker. A `*` segment matches every key of a record type or every index of an array. */
  keys: ReadonlySet<string>;
}

function collectPlaces(type: string, prefix: string[], places: { whole: boolean; keys: Set<string> }): void {
  for (const member of splitTop(type, '|')) {
    if (member.startsWith('(') && member.endsWith(')')) { collectPlaces(member.slice(1, -1), prefix, places); continue; }
    if (member === 'Missing') {
      if (prefix.length === 0) places.whole = true;
      else places.keys.add(prefix.join('.'));
      continue;
    }
    const array = /^(?:readonly\s+)?(.*)\[\]$/s.exec(member) ?? /^(?:Readonly)?Array<(.*)>$/s.exec(member);
    if (array) { collectPlaces(array[1]!, [...prefix, '*'], places); continue; }
    const readonly = /^Readonly<(.*)>$/s.exec(member);
    if (readonly) { collectPlaces(readonly[1]!, prefix, places); continue; }
    const record = /^Record<(.*)>$/s.exec(member);
    if (record) { collectPlaces(splitTop(record[1]!, ',').slice(1).join(','), [...prefix, '*'], places); continue; }
    const object = /^\{(.*)\}$/s.exec(member);
    if (object) {
      for (const entry of splitTop(object[1]!, ';,')) {
        const property = /^(?:readonly\s+)?(?:'([^']+)'|"([^"]+)"|([A-Za-z0-9_]+))\??:\s*(.*)$/s.exec(entry);
        if (property) collectPlaces(property[4]!, [...prefix, property[1] ?? property[2] ?? property[3]!], places);
      }
    }
  }
}

/** Where a field's declared type lists `Missing` (spec 3.1, 12.1): the whole field, or dotted paths below it at any depth. */
export function markerPlaces(type: string): MarkerPlaces {
  const places = { whole: false, keys: new Set<string>() };
  collectPlaces(type, [], places);
  return places;
}

/** True when a marker at `path` below the field sits where the field's type lists `Missing`. */
function placed(places: MarkerPlaces, path: readonly string[]): boolean {
  if (path.length === 0) return places.whole;
  return [...places.keys].some(key => {
    const parts = key.split('.');
    return parts.length === path.length && parts.every((part, i) => part === '*' || part === path[i]);
  });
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

/** A marker found anywhere under a value, with its path below the value. */
export function markersIn(value: unknown, path: string[] = []): { path: string[]; value: Missing }[] {
  if (isMissing(value)) return [{ path, value }];
  if (Array.isArray(value)) return value.flatMap((v, i) => markersIn(v, [...path, String(i)]));
  if (value instanceof Map) return [...value].flatMap(([k, v]) => markersIn(v, [...path, String(k)]));
  if (isObject(value)) return Object.entries(value).flatMap(([k, v]) => markersIn(v, [...path, k]));
  return [];
}

/**
 * The marker findings of one resolved view (spec 12.1, 12.3 check 2): a marker sits only where the field's type lists `Missing`,
 * its note is the fixed sentence of its code, and `none-in-this-game` sits on a whole field of an overlay and nowhere else.
 */
function markerFindings(records: ReadonlyMap<string, InterfaceDoc>, record: string, label: string, view: Obj, snapshot: boolean): Finding[] {
  const fields = new Map(fieldsOf(records, record).map(f => [f.name, f]));
  const out: Finding[] = [];
  for (const [name, value] of Object.entries(view)) {
    if (name === 'history') continue;
    const places = markerPlaces(fields.get(name)?.type ?? '');
    for (const { path, value: held } of markersIn(value)) {
      const at = [name, ...path].join('.');
      if (!placed(places, path)) out.push(error('history:markers', `${label}: a missing marker sits at ${at}, and the type does not list Missing there`));
      if (held.note !== NOTES[held.missing]) out.push(error('history:markers', `${label}: the missing marker at ${at} does not carry the fixed note of ${held.missing}`));
      if (held.missing === 'none-in-this-game' && (snapshot || path.length > 0)) {
        out.push(error('history:markers', `${label}: none-in-this-game sits at ${at}, and it belongs only on a whole optional field of an overlay`));
      }
    }
  }
  return out;
}

/** `history:markers`: markers sit only where the type lists `Missing`, with the fixed notes (spec 12.1, 12.3 check 2). Per-view. */
export const markerHook: ViewHook = {
  id: 'history:markers',
  scope: 'per-view',
  run({ output, id, vg, view }, { records }) {
    const info = HISTORY_OUTPUTS[output];
    return info ? markerFindings(records, info.record, `${output} "${id}"${vg ? ` in ${vg}` : ''}`, view, vg === null) : [];
  },
};

/**
 * Outputs outside `HISTORY_OUTPUTS` that may hold a marker, to the record interface that lists where. Empty today: no such output
 * lists `Missing`, so a marker in one fails. 033 and 039 add the outputs whose types gain `Missing`.
 */
export const SNAPSHOT_MARKER_RECORDS: Readonly<Record<string, string>> = {};

/** `history:markers` for outputs the view hooks skip: a marker anywhere the type does not list `Missing` fails (spec 12.1), one finding per output. */
export function checkSnapshotMarkers(data: ReadonlyMap<string, unknown>, records: ReadonlyMap<string, InterfaceDoc>, listed: Readonly<Record<string, string>> = SNAPSHOT_MARKER_RECORDS): Finding[] {
  const out: Finding[] = [];
  for (const [output, value] of data) {
    if (Object.hasOwn(HISTORY_OUTPUTS, output)) continue;
    const record = listed[output];
    if (record) {
      for (const row of rows(value)) if (isObject(row)) out.push(...markerFindings(records, record, `${output} "${String(row.id)}"`, row, true));
      continue;
    }
    const first = markersIn(value)[0];
    if (first) out.push(error('history:markers', `${output}: a missing marker sits at ${first.path.join('.') || '(the whole output)'}, and the type does not list Missing there`));
  }
  return out;
}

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
  const moves = new Map(rows(data.get('moves')).filter(isObject).map(m => [String(m.id), m]));
  /** The attacking types a group's chart keys on, sorted. Empty when the build holds no types. */
  const attackingAt = (gen: number) => [...types.values()].filter(t => !NON_ATTACKING_TYPES.has(String(t.id)) && typePresent(t, gen)).map(t => String(t.id)).sort();

  for (const [output, info] of Object.entries(HISTORY_OUTPUTS)) {
    const fields = fieldsOf(records, info.record);
    const fieldOrder = fields.map(f => f.name);
    const historyFields = fields.filter(f => f.history);
    for (const row of rows(data.get(output))) {
      if (!isObject(row) || typeof row.id !== 'string') continue;
      const id = row.id;
      const at = `${output} "${id}"`;
      for (const f of historyFields) {
        const path = Object.hasOwn(row, f.name) ? nullAt(row[f.name], [f.name]) : undefined;
        if (path) out.push(error('history:null', `${at}: ${path} holds null, so write a marker or omit the field`));
      }
      if (output === 'types' && isObject(row.damageTaken) && types.size > 0) out.push(...chartKeyFindings(`${at}`, Object.keys(row.damageTaken), attackingAt(SNAPSHOT_GENERATION)));
      if (row.history === undefined) continue;
      if (!isObject(row.history) || Object.keys(row.history).length === 0) { out.push(error('history:canonical', `${at}: an empty history must be omitted`)); continue; }
      const keys = Object.keys(row.history);
      const known = keys.filter(k => order.includes(k));
      if (known.some((k, i) => i > 0 && order.indexOf(known[i - 1]!) > order.indexOf(k))) out.push(error('history:order', `${at}: history keys are not in version-groups.json order`));
      for (const [vg, overlay] of Object.entries(row.history)) {
        if (!isObject(overlay) || Object.keys(overlay).length === 0) { out.push(error('history:canonical', `${at} in ${vg}: an empty overlay must be omitted`)); continue; }
        const positions = Object.keys(overlay).map(n => fieldOrder.indexOf(n)).filter(p => p >= 0);
        if (positions.some((p, i) => i > 0 && positions[i - 1]! > p)) out.push(error('history:order', `${at} in ${vg}: overlay fields are not in record order`));
        for (const [name, value] of Object.entries(overlay)) {
          if (Object.hasOwn(row, name) && isDeepStrictEqual(value, row[name])) out.push(error('history:canonical', `${at} in ${vg}: ${name} equals the snapshot value, so the overlay must omit it`));
          const tagged = fields.find(f => f.name === name);
          if (!tagged?.history) out.push(error('history:tags', `${at} in ${vg}: overlay field ${name} lacks the @history tag`));
          else {
            const path = nullAt(value, [name]);
            if (path) out.push(error('history:null', `${at} in ${vg}: ${path} holds null, so write a marker or omit the field`));
          }
          if (isMissing(value) && value.missing === 'none-in-this-game' && !(tagged?.optional && row[name] !== undefined && !isMissing(row[name]))) {
            out.push(error('history:markers', `${at} in ${vg}: ${name} is none-in-this-game, and that fits only an optional field the snapshot holds`));
          }
        }
        const gen = generation.get(vg);
        if (gen === undefined) continue;
        const kind = ROSTER_KIND[output];
        const roster = kind ? rosters[vg]?.[kind] : undefined;
        const absent = output === 'types' ? !typePresent(row, gen) : Boolean(kind && roster && !roster.present?.includes(id) && !roster.unknown?.includes(id));
        if (absent && !conflicts?.allows(`${info.kind}:${id}:presence:${vg}`)) out.push(error('history:overlay-reference', `${at} has an overlay in ${vg}, where it is absent`));
        for (const { type, field } of namedTypes(overlay)) {
          if (field.startsWith('damageTaken.') && NON_ATTACKING_TYPES.has(type)) {
            out.push(error('history:overlay-reference', `${at} in ${vg}: damageTaken keys on "${type}", which never attacks`));
            continue;
          }
          const target = types.get(type);
          const problem = !target ? 'which does not exist' : !typePresent(target, gen) ? 'which is absent there' : undefined;
          if (problem && !conflicts?.allows(`${info.kind}:${id}:${field}:${vg}`)) out.push(error('history:overlay-reference', `${at} in ${vg} names type "${type}", ${problem}`));
        }
        if (output === 'types' && isObject(overlay.damageTaken) && types.size > 0) out.push(...chartKeyFindings(`${at} in ${vg}`, Object.keys(overlay.damageTaken), attackingAt(gen), true));
      }
    }
  }
  // An `unknown` governor leaves the field it governs unwritable either way, unless the governing move does not exist yet, which reads `future`.
  for (const [field, governor] of Object.entries(PRESENCE_GOVERNORS)) {
    const record = field.split('.')[0]!;
    if (!Object.values(HISTORY_OUTPUTS).some(o => o.record === record) || !fieldsOf(records, record).some(f => f.name === field.split('.')[1] && f.history)) continue;
    const introducedIn = Number(moves.get(governor.id)?.introducedIn);
    for (const [vg, roster] of Object.entries(rosters)) {
      const gen = generation.get(vg);
      if (gen !== undefined && introducedIn > gen) continue;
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

/** The generation the snapshot reads: Scarlet and Violet's final patch (spec 4.1). */
const SNAPSHOT_GENERATION = 9;

/** The dotted path of the first `null` under a value, or undefined. */
function nullAt(value: unknown, path: string[]): string | undefined {
  if (value === null) return path.join('.');
  const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v] as const) : isObject(value) ? Object.entries(value) : [];
  for (const [key, v] of entries) {
    const found = nullAt(v, [...path, key]);
    if (found) return found;
  }
  return undefined;
}

/** Each type an overlay names, with the conflict-key field path that excuses it. */
function namedTypes(overlay: Obj): { type: string; field: string }[] {
  const out: { type: string; field: string }[] = [];
  if (isObject(overlay.damageTaken)) out.push(...Object.keys(overlay.damageTaken).map(type => ({ type, field: `damageTaken.${type}` })));
  if (typeof overlay.type === 'string') out.push({ type: overlay.type, field: 'type' });
  if (Array.isArray(overlay.types)) out.push(...overlay.types.filter((t): t is string => typeof t === 'string').map(type => ({ type, field: 'types' })));
  if (isObject(overlay.naturalGift) && typeof overlay.naturalGift.type === 'string') out.push({ type: overlay.naturalGift.type, field: 'naturalGift.type' });
  return out;
}

/** A chart's keys are the attacking types present, no more and no fewer. `overlay` leaves the absent and non-attacking keys to the named-type check. */
function chartKeyFindings(label: string, keys: readonly string[], expected: readonly string[], overlay = false): Finding[] {
  const out: Finding[] = [];
  for (const t of expected) if (!keys.includes(t)) out.push(error('history:overlay-reference', `${label}: damageTaken lacks the attacking type "${t}"`));
  if (!overlay) {
    for (const k of keys) if (!expected.includes(k)) out.push(error('history:overlay-reference', `${label}: damageTaken keys on "${k}", which is not an attacking type present there`));
  }
  return out;
}

/** All history checks over the build's in-memory model. */
export function checkHistory(data: ReadonlyMap<string, unknown>, conflicts?: ExceptionSet, records: ReadonlyMap<string, InterfaceDoc> = loadRecordTypes()): Finding[] {
  return [
    ...checkHistoryKeys(data),
    ...checkHistoryTags(records),
    ...checkOverlays({ data, records, conflicts }),
    ...runViewHooks(data, VIEW_HOOKS, { records }),
    ...checkSnapshotMarkers(data, records),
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
