import { isDeepStrictEqual } from 'node:util';
import { HISTORY_OUTPUTS } from '../checks/history';
import { RELEASE_ORDER } from '../history/groups';
import { compareCodeUnits } from './hash';
import type { OutputFile } from './writer';

type Obj = Record<string, unknown>;
const isObject = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const rows = (value: unknown): unknown[] => Array.isArray(value) ? value : value instanceof Map ? [...value.values()] : isObject(value) ? Object.values(value) : [];

/** How many history entries one `kind.field` holds, and in how many records. */
export interface DifferenceCount {
  field: string;
  /** (record, version group) overlays that hold the field. */
  overlays: number;
  records: number;
  /** Times the field's effective value changes from one version group to the next, in release order, summed over records. */
  changes: number;
}

export interface GroupHistoryCount {
  group: string;
  overlays: number;
  fields: number;
}

export interface PresenceCount {
  group: string;
  kind: string;
  present: number;
  unknown: number;
}

/** The history and presence part of the build report (spec 13.6 and 12.5). It reports and never gates. */
export interface HistoryReport {
  /** The `history.<kind>` overlays per record kind. */
  overlaysByKind: { kind: string; overlays: number; records: number }[];
  differences: DifferenceCount[];
  byGroup: GroupHistoryCount[];
  presence: PresenceCount[];
  /** The largest files that carry a `history` key, largest first. */
  largest: { path: string; bytes: number }[];
  /** Presence kinds a group's sources do not cover. */
  notInSourcesPresence: { group: string; kind: string }[];
  /** Mechanics a group's sources do not show. */
  notInSourcesMechanics: { group: string; mechanic: string }[];
}

export const LARGEST_HISTORY_FILES = 10;

/** `"history":` opens the key at the record's top level in a compact or pretty file. */
const HISTORY_KEY = /"history":/;

/** The largest history-bearing files of the tree, largest first, ties by path. */
export function largestHistoryFiles(files: readonly OutputFile[], count = LARGEST_HISTORY_FILES): { path: string; bytes: number }[] {
  return files
    .filter(f => HISTORY_KEY.test(f.content))
    .map(f => ({ path: f.path, bytes: Buffer.byteLength(f.content) }))
    .sort((a, b) => b.bytes - a.bytes || compareCodeUnits(a.path, b.path))
    .slice(0, count);
}

/** Overlay, difference and presence counts from the build's outputs. Difference counts use the first segment of each overlay key. */
export function collectHistory(data: ReadonlyMap<string, unknown>, files: readonly OutputFile[]): HistoryReport {
  const kinds = new Map<string, { overlays: number; records: number }>();
  const fields = new Map<string, { overlays: number; records: Set<string>; changes: number }>();
  const groups = new Map<string, { overlays: number; fields: number }>();
  const known = rows(data.get('versionGroups')).flatMap(g => isObject(g) && typeof g.id === 'string' ? [g.id] : []);
  const order = [...RELEASE_ORDER.filter(g => known.includes(g)), ...known.filter(g => !RELEASE_ORDER.includes(g))];
  const presenceByGroup = data.get('presence');
  /** True when the group's roster for the record's presence kind lists neither a present nor an unknown entry for the record, so the record did not exist there. */
  const absentIn = (output: string, id: string, group: string): boolean => {
    if (!isObject(presenceByGroup)) return false;
    const byKind = presenceByGroup[group];
    const roster = isObject(byKind) ? byKind[output] : undefined;
    if (!isObject(roster)) return false;
    const listed = (state: string) => Array.isArray(roster[state]) && (roster[state] as unknown[]).includes(id);
    return !listed('present') && !listed('unknown');
  };
  for (const [output, info] of Object.entries(HISTORY_OUTPUTS)) {
    for (const row of rows(data.get(output))) {
      if (!isObject(row) || !isObject(row.history)) continue;
      const entries = Object.entries(row.history);
      if (entries.length === 0) continue;
      const kind = kinds.get(info.kind) ?? { overlays: 0, records: 0 };
      kind.overlays += entries.length;
      kind.records++;
      kinds.set(info.kind, kind);
      for (const [group, overlay] of entries) {
        const held = groups.get(group) ?? { overlays: 0, fields: 0 };
        held.overlays++;
        for (const key of isObject(overlay) ? Object.keys(overlay) : []) {
          const field = `${info.kind}.${key}`;
          const count = fields.get(field) ?? { overlays: 0, records: new Set<string>(), changes: 0 };
          count.overlays++;
          count.records.add(String(row.id ?? ''));
          fields.set(field, count);
          held.fields++;
        }
        groups.set(group, held);
      }
      const { history, ...snapshot } = row;
      const overlays = history as Obj;
      for (const key of new Set(Object.values(overlays).flatMap(o => isObject(o) ? Object.keys(o) : []))) {
        const values = order
          .filter(group => !absentIn(output, String(row.id ?? ''), group))
          .map(group => { const o = overlays[group]; return isObject(o) && key in o ? o[key] : snapshot[key]; });
        let changes = 0;
        for (let i = 1; i < values.length; i++) if (!isDeepStrictEqual(values[i - 1], values[i])) changes++;
        fields.get(`${info.kind}.${key}`)!.changes += changes;
      }
    }
  }
  const presence: PresenceCount[] = [];
  const presenceData = data.get('presence');
  if (isObject(presenceData)) {
    for (const group of Object.keys(presenceData).sort(compareCodeUnits)) {
      const byKind = presenceData[group];
      if (!isObject(byKind)) continue;
      for (const kind of Object.keys(byKind).sort(compareCodeUnits)) {
        const roster = byKind[kind];
        if (!isObject(roster)) continue;
        const size = (state: string) => (Array.isArray(roster[state]) ? (roster[state] as unknown[]).length : 0);
        presence.push({ group, kind, present: size('present'), unknown: size('unknown') });
      }
    }
  }
  const notInSourcesPresence: HistoryReport['notInSourcesPresence'] = [];
  const notInSourcesMechanics: HistoryReport['notInSourcesMechanics'] = [];
  for (const row of rows(data.get('versionGroups'))) {
    if (!isObject(row) || typeof row.id !== 'string') continue;
    for (const [kind, state] of Object.entries(isObject(row.presenceCoverage) ? row.presenceCoverage : {})) if (state === 'not-in-sources') notInSourcesPresence.push({ group: row.id, kind });
    for (const [mechanic, state] of Object.entries(isObject(row.mechanics) ? row.mechanics : {})) if (state === 'not-in-sources') notInSourcesMechanics.push({ group: row.id, mechanic });
  }
  const byGroupKey = <T extends { group: string }>(a: T, b: T) => compareCodeUnits(a.group, b.group);
  return {
    overlaysByKind: [...kinds].map(([kind, v]) => ({ kind, ...v })).sort((a, b) => compareCodeUnits(a.kind, b.kind)),
    differences: [...fields].map(([field, v]) => ({ field, overlays: v.overlays, records: v.records.size, changes: v.changes })).sort((a, b) => compareCodeUnits(a.field, b.field)),
    byGroup: [...groups].map(([group, v]) => ({ group, ...v })).sort(byGroupKey),
    presence,
    largest: largestHistoryFiles(files),
    notInSourcesPresence: notInSourcesPresence.sort((a, b) => byGroupKey(a, b) || compareCodeUnits(a.kind, b.kind)),
    notInSourcesMechanics: notInSourcesMechanics.sort((a, b) => byGroupKey(a, b) || compareCodeUnits(a.mechanic, b.mechanic)),
  };
}

/** The `## History and presence` section as markdown lines. */
export function renderHistory(history: HistoryReport): string[] {
  const lines = ['', '## History and presence', ''];
  lines.push('### Overlays per record kind', '', '| Kind | Overlays | Records |', '| --- | ---: | ---: |');
  for (const k of history.overlaysByKind) lines.push(`| ${k.kind} | ${k.overlays} | ${k.records} |`);
  if (history.overlaysByKind.length === 0) lines.push('| none | 0 | 0 |');
  lines.push('', '### Differences per field', '', 'Overlays that hold the field, the records they sit in, and the changes: how often the effective value differs from the previous version group in release order, summed over records. A change into or out of a missing marker counts too. This is not the unit of the spec Appendix A baseline (row 95), which counts (record, generation) pairs whose value differs from Gen 9 (item price counts PokeAPI rows per version group), so the two do not compare.', '', '| Field | Overlays | Records | Changes |', '| --- | ---: | ---: | ---: |');
  for (const d of history.differences) lines.push(`| ${d.field} | ${d.overlays} | ${d.records} | ${d.changes} |`);
  if (history.differences.length === 0) lines.push('| none | 0 | 0 | 0 |');
  lines.push('', '### Overlays per version group', '', '| Version group | Overlays | Fields |', '| --- | ---: | ---: |');
  for (const g of history.byGroup) lines.push(`| ${g.group} | ${g.overlays} | ${g.fields} |`);
  lines.push('', '### Presence per version group', '', '| Version group | Kind | Present | Unknown |', '| --- | --- | ---: | ---: |');
  for (const p of history.presence) lines.push(`| ${p.group} | ${p.kind} | ${p.present} | ${p.unknown} |`);
  lines.push('', `### Largest history files (${LARGEST_HISTORY_FILES})`, '', '| File | Bytes |', '| --- | ---: |');
  for (const f of history.largest) lines.push(`| ${f.path} | ${f.bytes} |`);
  if (history.largest.length === 0) lines.push('| none | 0 |');
  lines.push('', '### Not in the sources', '');
  lines.push(`- Presence cells (${history.notInSourcesPresence.length}): ${history.notInSourcesPresence.map(c => `${c.group}.${c.kind}`).join(', ') || 'none'}`);
  lines.push(`- Mechanics cells (${history.notInSourcesMechanics.length}): ${history.notInSourcesMechanics.map(c => `${c.group}.${c.mechanic}`).join(', ') || 'none'}`);
  return lines;
}
