import { readFile } from 'node:fs/promises';
import type { IdLists, Renames } from '../release/diff';

/** The curated renames file, relative to the repo root. */
export const RENAMES_FILE = 'curated/renames.json';
/** Entity IDs of the 0.1.x releases, which have no build manifest to serve as a baseline. */
export const LEGACY_IDS_FILE = 'curated/legacy-ids.json';

/** One rename as it happened. */
export interface RenameEntry {
  /** Entity namespace, as keyed in `renames.json`. */
  type: string;
  from: string;
  to: string;
  reason: string;
  /** Date the entry was added, `YYYY-MM-DD`. */
  added: string;
}

const FIELDS = ['type', 'from', 'to', 'reason', 'added'] as const;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Validates `{ "entries": [{ "type", "from", "to", "reason", "added" }] }`. Malformed entries are left out. */
export function parseRenames(file: string, json: unknown): { entries: RenameEntry[]; errors: string[] } {
  const entries: RenameEntry[] = [];
  const errors: string[] = [];
  if (!isObject(json) || !Array.isArray(json.entries) || Object.keys(json).length !== 1) return { entries, errors: [`${file}: expected an object with only an "entries" array`] };
  const seen = new Set<string>();
  json.entries.forEach((raw, i) => {
    const where = `${file} entry ${i}`;
    if (!isObject(raw)) return void errors.push(`${where}: not an object`);
    const bad = FIELDS.filter(f => typeof raw[f] !== 'string' || (raw[f] as string).trim() === '');
    const extra = Object.keys(raw).filter(k => !(FIELDS as readonly string[]).includes(k));
    if (bad.length || extra.length) return void errors.push(`${where}: ${[...bad.map(f => `missing "${f}"`), ...extra.map(f => `unknown field "${f}"`)].join(', ')}`);
    const entry = raw as unknown as RenameEntry;
    if (!DATE_PATTERN.test(entry.added) || Number.isNaN(Date.parse(entry.added))) return void errors.push(`${where}: "added" must be a date like 2026-01-31`);
    const key = `${entry.type}:${entry.from}`;
    if (seen.has(key)) return void errors.push(`${where}: ${key} is listed twice`);
    seen.add(key);
    entries.push(entry);
  });
  return { entries, errors };
}

const byKey = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Builds the shipped `{type: {oldId: currentId}}` table, following written entries only, and checks it against the current IDs. */
export function flattenRenames(entries: readonly RenameEntry[], current: IdLists): { table: Renames; errors: string[] } {
  const table: Renames = {};
  const errors: string[] = [];
  const types = [...new Set(entries.map(e => e.type))].sort(byKey);
  for (const type of types) {
    const ids = new Set(current[type] ?? []);
    const next = new Map(entries.filter(e => e.type === type).map(e => [e.from, e.to]));
    const rows: [string, string][] = [];
    for (const from of [...next.keys()].sort(byKey)) {
      const seen = new Set([from]);
      let to = next.get(from)!;
      while (next.has(to) && !seen.has(to)) {
        seen.add(to);
        to = next.get(to)!;
      }
      if (seen.has(to)) errors.push(`${type}:${from} is part of a rename cycle`);
      else if (ids.has(from)) errors.push(`${type}:${from} is a current ID, so its entry must be removed`);
      else if (!ids.has(to)) errors.push(`${type}:${from} ends at "${to}", which is not a current ${type} ID`);
      else rows.push([from, to]);
    }
    if (rows.length) table[type] = Object.fromEntries(rows);
  }
  return { table, errors };
}

/** Entries whose `from` is in none of the known ID lists: a typo, or an ID that never shipped. */
export function unknownFroms(entries: readonly RenameEntry[], known: readonly IdLists[]): RenameEntry[] {
  const sets = new Set(known.flatMap(lists => Object.entries(lists).flatMap(([type, ids]) => ids.map(id => `${type}:${id}`))));
  return entries.filter(e => !sets.has(`${e.type}:${e.from}`));
}

/** Release check: each `from` shipped in 0.1.x, is in the baseline release's ID list, or is already in its table. */
export function neverShipped(entries: readonly RenameEntry[], legacy: IdLists, baseline: { ids: IdLists; renames: Renames } | null): string[] {
  const listed = baseline ? Object.fromEntries(Object.entries(baseline.renames).map(([type, table]) => [type, Object.keys(table)])) : {};
  return unknownFroms(entries, [legacy, baseline?.ids ?? {}, listed]).map(e => `${e.type}:${e.from} never shipped: it is not a 0.1.x ID and not in the baseline release`);
}

export function parseLegacyIds(json: unknown): IdLists {
  if (!isObject(json) || !isObject(json.ids)) throw new Error(`${LEGACY_IDS_FILE}: expected an object with an "ids" object`);
  return json.ids as IdLists;
}

/** Reads and validates a curated renames file. A missing file means no renames. */
export async function readRenames(path: string): Promise<{ entries: RenameEntry[]; errors: string[] }> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { entries: [], errors: [] };
    throw err;
  }
  try {
    return parseRenames(path, JSON.parse(text));
  } catch (err) {
    return { entries: [], errors: [`${path}: invalid JSON (${(err as Error).message})`] };
  }
}
