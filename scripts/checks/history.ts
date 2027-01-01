import { isDeepStrictEqual } from 'node:util';
import type { z } from 'zod';
import { overlaySchemas } from '../schema/overlay';
import { applyOverlay, type History } from '../../src/overlay.ts';
import { isMissing, type Missing } from '../../src/missing.ts';
import { parseRecords, resolveFields, type InterfaceDoc } from '../docs/records';
import { NON_ATTACKING_TYPES } from '../history/chart';
import { checkFormeHistory } from './formeHistory';
import { MECHANIC_TABLE, OVERLAY_MARKER_FIELDS, OVERLAY_MARKER_PLACES, PRESENCE_GOVERNORS } from '../history/mechanicTable';
import { NOTES } from '../history/markers';
import { typePresentAt } from '../history/typeOverlays';
import { markerPlaces, placed } from '../history/places';
import type { ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';
import type { GroupRoster, Rosters } from '../history/entityGate.ts';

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

const ROSTER_KIND: Readonly<Record<string, keyof GroupRoster>> = { formes: 'formes', moves: 'moves', abilities: 'abilities', items: 'items' };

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

const ODDS_NOTE = /^random, odds unknown$/;
const NAME_NOTE = /^Bulbapedia writes "[^"]+", and no second source confirms the name\.$/;

/** Places whose note says what is missing there, as decision ticket 039 words it, with list positions as `*`. */
const OWN_NOTE_PLACES: ReadonlyMap<string, RegExp> = new Map([
  ['Eateries.battle-cafe.odds', ODDS_NOTE], ['Eateries.battle-buffet.dishes.*.name', NAME_NOTE], ['Eateries.battle-buffet.line.startingServings.odds', ODDS_NOTE],
  ['Eateries.battle-buffet.line.dishOdds', ODDS_NOTE], ['Eateries.battle-buffet.line.trainerPerDish.odds', ODDS_NOTE],
  ['Eateries.mauville-food-court.meals.*.name', NAME_NOTE], ['Eateries.mauville-food-court.meals.*.rewards.allTrainersBeaten.*.odds', ODDS_NOTE],
]);

const shadowRecord = (record: string, view: Obj): string | undefined =>
  record === 'Move' && view.type === 'shadow' ? 'ShadowMove' : record === 'PokemonType' && view.id === 'shadow' ? 'ShadowType' : undefined;

/**
 * The marker findings of one resolved view (spec 12.1, 12.3 check 2): a marker sits only where the field's type lists `Missing`,
 * its note is the fixed sentence of its code unless the place is one of `OWN_NOTE_PLACES`, and `none-in-this-game` sits on a whole field of an overlay and nowhere else.
 */
function markerFindings(records:ReadonlyMap<string, InterfaceDoc>, record: string, label: string, view: Obj, snapshot: boolean): Finding[] {
  // A file name such as `'paldea-meals'` is a quoted member name.
  const fields = new Map(fieldsOf(records, record).map(f => [f.name.replace(/^'|'$/g, ''), f]));
  const out: Finding[] = [];
  for (const [name, value] of Object.entries(view)) {
    if (name === 'history') continue;
    const places = markerPlaces(fields.get(name)?.type ?? '', type => fieldsOf(records, type));
    for (const { path, value: held } of markersIn(value)) {
      const at = [name, ...path].join('.');
      const overlayOnly = !snapshot && (path.length === 0 ? OVERLAY_MARKER_FIELDS.has(`${record}.${name}`) : OVERLAY_MARKER_PLACES.has(`${record}.${at}`));
      if (!overlayOnly && !placed(places, path)) out.push(error('history:markers', `${label}: a missing marker sits at ${at}, and the type does not list Missing there`));
      if (held.note !== NOTES[held.missing] && !OWN_NOTE_PLACES.get(`${record}.${at.replace(/\.\d+(?=\.|$)/g, '.*')}`)?.test(held.note)) out.push(error('history:markers', `${label}: the missing marker at ${at} does not carry the fixed note of ${held.missing}`));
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
    return info ? markerFindings(records, shadowRecord(info.record, view) ?? info.record,`${output} "${id}"${vg ? ` in ${vg}` : ''}`, view, vg === null) : [];
  },
};

/**
 * Outputs outside `HISTORY_OUTPUTS` that may hold a marker, to the record interface that lists where. A marker in any other fails.
 * `pokedexes` lists its `introducedIn` (039), and `formesBase`, the forme rows before the overlays, lists its four fields. `statusConditions` lists the values its rules leave unsourced.
 */
export const SNAPSHOT_MARKER_RECORDS: Readonly<Record<string, string>> = { pokedexes: 'Pokedex', formesBase: 'Forme', formeSnapshots: 'Forme', itemSnapshots: 'Item', berries: 'Berry', moveSnapshots: 'Move', typeSnapshots: 'PokemonType', statusConditions: 'StatusCondition', statRules: 'StatRules', battleRules: 'BattleRules', eateries: 'Eateries' };

/** Listed outputs that are one record, not rows of records. */
const WHOLE_OUTPUTS: ReadonlySet<string> = new Set(['statRules', 'battleRules', 'eateries']);

/** `history:markers` for outputs the view hooks skip: a marker anywhere the type does not list `Missing` fails (spec 12.1), one finding per output. */
export function checkSnapshotMarkers(data: ReadonlyMap<string, unknown>, records: ReadonlyMap<string, InterfaceDoc>, listed: Readonly<Record<string, string>> = SNAPSHOT_MARKER_RECORDS): Finding[] {
  const out: Finding[] = [];
  for (const [output, value] of data) {
    // `history` is the settled values the writers read, markers included.
    if (output === 'history' || Object.hasOwn(HISTORY_OUTPUTS, output)) continue;
    const record = listed[output];
    if (record) {
      const whole = WHOLE_OUTPUTS.has(output);
      for (const row of whole ? [value] : rows(value)) if (isObject(row)) out.push(...markerFindings(records, shadowRecord(record, row) ?? record, whole ? output : `${output} "${String(row.id)}"`, row, true));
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

const typePresent = (type: Obj, generation: number, group?: string) => typePresentAt({
  id: String(type.id),
  introducedIn: typeof type.introducedIn === 'number' ? type.introducedIn : 0,
  ...(typeof type.lastGeneration === 'number' ? { lastGeneration: type.lastGeneration } : {}),
}, generation, group);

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
  const rosters = isObject(data.get('presence')) ? data.get('presence') as Rosters : {};
  const types = new Map(rows(data.get('types')).filter(isObject).map(t => [String(t.id), t]));
  const moves = new Map(rows(data.get('moves')).filter(isObject).map(m => [String(m.id), m]));
  /** The attacking types a group's chart keys on, sorted. Empty when the build holds no types. */
  const attackingAt = (gen: number, vg?: string) => [...types.values()].filter(t => !NON_ATTACKING_TYPES.has(String(t.id)) && typePresent(t, gen, vg)).map(t => String(t.id)).sort();

  for (const [output, info] of Object.entries(HISTORY_OUTPUTS)) {
    for (const row of rows(data.get(output))) {
      if (!isObject(row) || typeof row.id !== 'string') continue;
      const fields = fieldsOf(records, shadowRecord(info.record, row) ?? info.record);
      const fieldOrder = fields.map(f => f.name);
      const historyFields = fields.filter(f => f.history);
      const id = row.id;
      const at = `${output} "${id}"`;
      for (const f of historyFields) {
        const path = Object.hasOwn(row, f.name) ? nullAt(row[f.name], [f.name]) : undefined;
        if (path) out.push(error('history:null', `${at}: ${path} holds null, so write a marker or omit the field`));
      }
      if (output === 'types' && isObject(row.damageTaken) && !isMissing(row.damageTaken) && types.size > 0) out.push(...chartKeyFindings(`${at}`, Object.keys(row.damageTaken), attackingAt(SNAPSHOT_GENERATION)));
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
          if (isMissing(value) && value.missing === 'none-in-this-game' && !(tagged?.optional && row[name] !== undefined)) {
            out.push(error('history:markers', `${at} in ${vg}: ${name} is none-in-this-game, and that fits only an optional field the snapshot holds`));
          }
        }
        const gen = generation.get(vg);
        if (gen === undefined) continue;
        const kind = ROSTER_KIND[output];
        const roster = kind ? rosters[vg]?.[kind] : undefined;
        const absent = output === 'types' ? !typePresent(row, gen, vg) :Boolean(kind && roster && !roster.present?.includes(id) && !roster.unknown?.includes(id));
        if (absent && !conflicts?.allows(`${info.kind}:${id}:presence:${vg}`)) out.push(error('history:overlay-reference', `${at} has an overlay in ${vg}, where it is absent`));
        for (const { type, field } of namedTypes(overlay)) {
          if (field.startsWith('damageTaken.') && NON_ATTACKING_TYPES.has(type)) {
            out.push(error('history:overlay-reference', `${at} in ${vg}: damageTaken keys on "${type}", which never attacks`));
            continue;
          }
          const target = types.get(type);
          const problem = !target ? 'which does not exist' : !typePresent(target, gen, vg) ? 'which is absent there' : undefined;
          if (problem && !conflicts?.allows(`${info.kind}:${id}:${field}:${vg}`)) out.push(error('history:overlay-reference', `${at} in ${vg} names type "${type}", ${problem}`));
        }
        if (output === 'types' && isObject(overlay.damageTaken) && types.size > 0) out.push(...chartKeyFindings(`${at} in ${vg}`, Object.keys(overlay.damageTaken), attackingAt(gen, vg), true));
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
        const ids = list[bucket];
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

const MAX_SCHEMA_FINDINGS = 20;

/**
 * `history:schema`: every overlay parses against the strict overlay schema derived from its record (spec 12.1). An overlay field
 * that is not a history field, a value of the wrong shape, and a marker at a place the type does not list or with a code the place
 * does not allow all fail here. One finding per overlay, and a capped number per output.
 */
export function checkOverlaySchemas(data: ReadonlyMap<string, unknown>, schemas: Readonly<Record<string, z.ZodType>> = overlaySchemas()): Finding[] {
  const out: Finding[] = [];
  for (const [output, info] of Object.entries(HISTORY_OUTPUTS)) {
    const schema = schemas[info.kind];
    if (!schema) continue;
    let failures = 0;
    for (const row of rows(data.get(output))) {
      if (!isObject(row) || !isObject(row.history)) continue;
      for (const [vg, overlay] of Object.entries(row.history)) {
        const r = (info.kind === 'move' && row.type === 'shadow' ? schemas.shadowMove! : schema).safeParse(overlay);
        if (r.success) continue;
        if (++failures > MAX_SCHEMA_FINDINGS) continue;
        const issue = r.error.issues[0]!;
        const more = r.error.issues.length > 1 ? ` (+${r.error.issues.length - 1} more)` : '';
        out.push(error('history:schema', `${output} "${String(row.id)}" in ${vg}: ${issue.path.join('.') || '(overlay)'}: ${issue.message}${more}`));
      }
    }
    if (failures > MAX_SCHEMA_FINDINGS) out.push(error('history:schema', `${failures - MAX_SCHEMA_FINDINGS} more ${output} overlays failed the derived overlay schema`));
  }
  return out;
}

/** All history checks over the build's in-memory model. */
export function checkHistory(data: ReadonlyMap<string, unknown>, conflicts?: ExceptionSet, records: ReadonlyMap<string, InterfaceDoc> = loadRecordTypes(), unreleasedHidden?: ExceptionSet): Finding[] {
  return [
    ...checkHistoryKeys(data),
    ...checkHistoryTags(records),
    ...checkOverlaySchemas(data),
    ...checkOverlays({ data, records, conflicts }),
    ...runViewHooks(data, VIEW_HOOKS, { records }),
    ...checkSnapshotMarkers(data, records),
    ...checkFormeHistory(data, unreleasedHidden),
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

export { markerPlaces, type MarkerPlaces } from '../history/places';
