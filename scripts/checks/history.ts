import type { Finding } from '../pipeline/report';

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

const rows = (value: unknown): unknown[] => Array.isArray(value) ? value : value instanceof Map ? [...value.values()] : isObject(value) ? Object.values(value) : [];

/** `history:keys`: every key of a record's `history` is a version group ID the build writes. */
export function checkHistoryKeys(data: ReadonlyMap<string, unknown>): Finding[] {
  const groups = new Set(rows(data.get('versionGroups')).flatMap(g => isObject(g) && typeof g.id === 'string' ? [g.id] : []));
  const findings: Finding[] = [];
  for (const [output, value] of data) {
    for (const row of rows(value)) {
      if (!isObject(row) || !isObject(row.history)) continue;
      for (const key of Object.keys(row.history)) {
        if (!groups.has(key)) findings.push({ severity: 'error', check: 'history:keys', message: `${output} "${String(row.id)}": history key "${key}" is not a version group` });
      }
    }
  }
  return findings;
}
