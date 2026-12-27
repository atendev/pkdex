import type { MissingCode } from '../../src/missing.ts';
import { HISTORY_OUTPUTS, markersIn } from '../checks/history';
import { compareCodeUnits } from './hash';

type Obj = Record<string, unknown>;
const isObject = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** One missing marker in the build: where it sits and why the value is missing. `group` is `null` at the top level. */
export interface MissingValue {
  kind: string;
  id: string;
  /** The field path below the record, such as `damageTaken.shadow`. */
  path: string;
  group: string | null;
  code: MissingCode;
}

/** How many markers one `kind.field` holds in one group (`null` is the top level). */
export interface MissingCount {
  field: string;
  group: string | null;
  count: number;
}

/** The missing-values section of the build report (spec 12.5). It reports and never gates. */
export interface MissingReport {
  total: number;
  /** The compact JSON bytes of every marker object, which is what the markers add to the files. */
  bytes: number;
  byCode: Record<MissingCode, number>;
  counts: MissingCount[];
  values: MissingValue[];
}

const CODES: readonly MissingCode[] = ['no-source', 'did-not-exist', 'none-in-this-game'];

/** Step outputs that no file carries. Their markers reach the files through the outputs built from them, so counting both would double the report. */
const INTERMEDIATE_OUTPUTS: ReadonlySet<string> = new Set(['formesBase', 'formeSnapshots', 'itemSnapshots', 'moveSnapshots', 'typeSnapshots', 'zaTextport', 'pkhex', 'xdCode', 'pret', 'history']);

/** The (id, record) pairs of an output: an array, a map, or an object keyed by ID. A value with no `id` is keyed by its position. */
function entries(value: unknown): [string, unknown][] {
  const pairs: [unknown, unknown][] = Array.isArray(value) ? value.map((v, i) => [i, v]) : value instanceof Map ? [...value] : isObject(value) ? Object.entries(value) : [];
  return pairs.map(([key, v]) => [isObject(v) && (typeof v.id === 'string' || typeof v.id === 'number') ? String(v.id) : String(key), v]);
}

const compareGroups = (a: string | null, b: string | null): number => (a === b ? 0 : a === null ? -1 : b === null ? 1 : compareCodeUnits(a, b));

/**
 * Every missing marker in the build's outputs: the snapshot of each record, then each group's overlay. Counts are per `kind.field`
 * per group, where the field is the first segment of the path. A record kind is its history kind, or the output name elsewhere.
 */
export function collectMissing(data: ReadonlyMap<string, unknown>): MissingReport {
  const values: MissingValue[] = [];
  let bytes = 0;
  const byCode: Record<MissingCode, number> = { 'no-source': 0, 'did-not-exist': 0, 'none-in-this-game': 0 };
  const take = (kind: string, id: string, group: string | null, value: unknown) => {
    for (const { path, value: held } of markersIn(value)) {
      values.push({ kind, id, path: path.join('.'), group, code: held.missing });
      bytes += Buffer.byteLength(JSON.stringify(held));
      byCode[held.missing]++;
    }
  };
  for (const [output, value] of data) {
    if (INTERMEDIATE_OUTPUTS.has(output)) continue;
    const kind = HISTORY_OUTPUTS[output]?.kind ?? output;
    for (const [id, row] of entries(value)) {
      if (!isObject(row) || !isObject(row.history)) {
        take(kind, id, null, row);
        continue;
      }
      const { history, ...snapshot } = row;
      take(kind, id, null, snapshot);
      for (const [group, overlay] of Object.entries(history as Obj)) take(kind, id, group, overlay);
    }
  }
  values.sort((a, b) => compareCodeUnits(a.kind, b.kind) || compareCodeUnits(a.id, b.id) || compareCodeUnits(a.path, b.path) || compareGroups(a.group, b.group));
  const tally = new Map<string, MissingCount>();
  for (const v of values) {
    const field = `${v.kind}.${v.path.split('.')[0] || '(value)'}`;
    const key = `${field}\0${v.group ?? ''}`;
    const held = tally.get(key) ?? { field, group: v.group, count: 0 };
    held.count++;
    tally.set(key, held);
  }
  const counts = [...tally.values()].sort((a, b) => compareCodeUnits(a.field, b.field) || compareGroups(a.group, b.group));
  return { total: values.length, bytes, byCode, counts, values };
}

/** The `## Missing values` section as markdown lines. Nothing gates on it. */
export function renderMissingValues(missing: MissingReport): string[] {
  const where = (group: string | null) => group ?? 'top level';
  const lines = ['', `## Missing values (${missing.total})`, ''];
  lines.push(`- Marker bytes: ${missing.bytes} (compact JSON of each marker object)`);
  lines.push(`- By code: ${CODES.map(code => `${code} ${missing.byCode[code]}`).join(', ')}`);
  if (missing.total === 0) return [...lines, '', 'None.'];
  lines.push('', '| Field | Group | Count |', '| --- | --- | ---: |');
  for (const c of missing.counts) lines.push(`| ${c.field} | ${where(c.group)} | ${c.count} |`);
  lines.push('');
  for (const v of missing.values) lines.push(`- ${v.kind} ${v.id} ${v.path || '(value)'} (${where(v.group)}): ${v.code}`);
  return lines;
}
