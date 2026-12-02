import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { ID_PATTERN } from './toId.ts';

/** PokeAPI resources that take crosswalk entries (spec 5.5). Closed resources must resolve every row. */
export const CLOSED_RESOURCES = ['pokemon', 'pokemon-species', 'pokemon-form', 'move', 'ability', 'type', 'nature', 'egg-group', 'pokedex'] as const;
export const RESOURCES = [...CLOSED_RESOURCES, 'item'] as const;
export type Resource = (typeof RESOURCES)[number];

const id = z.string().regex(ID_PATTERN);
const resource = z.enum(RESOURCES);
/** A source row is named by its PokeAPI name, or by its numeric id where the name is ambiguous (the duplicate Roseli Berry row). */
const rowRef = z.union([z.string().min(1), z.number().int()]);
const pair = z.object({ forme: id, appearance: id }).strict();
const reason = z.string().min(1);

export const CrosswalkEntrySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('map'), resource, row: rowRef, id }).strict(),
  z.object({ kind: z.literal('appearance'), resource, row: rowRef, forme: id, appearance: id }).strict(),
  z.object({ kind: z.literal('merge'), resource, rows: z.array(rowRef).min(2), primary: rowRef, target: z.union([id, pair]) }).strict(),
  z.object({ kind: z.literal('split'), resource, row: rowRef, ids: z.array(id).min(2), spriteOwner: id.optional() }).strict(),
  z.object({
    kind: z.literal('drop'),
    resource,
    row: rowRef.optional(),
    predicate: z.object({ field: z.literal('id'), op: z.enum(['>', '>=', '<', '<=']), value: z.number().int() }).strict().optional(),
    reason,
  }).strict().refine(e => (e.row === undefined) !== (e.predicate === undefined), 'a drop names a row or a predicate, not both'),
]);
export type CrosswalkEntry = z.infer<typeof CrosswalkEntrySchema>;

export const CrosswalkFileSchema = z.object({ entries: z.array(CrosswalkEntrySchema) }).strict();

export interface SourceRow {
  name: string;
  /** PokeAPI numeric id. Needed only for predicates and id-keyed entries. */
  id?: number;
}

export type Resolution =
  | { kind: 'id'; id: string; via: 'exact' | 'map' | 'merge'; primary: boolean }
  | { kind: 'appearance'; forme: string; appearance: string; via: 'appearance' | 'merge'; primary: boolean }
  | { kind: 'split'; ids: string[]; spriteOwner?: string }
  | { kind: 'drop'; reason: string }
  | { kind: 'unresolved' };

type MergeEntry = Extract<CrosswalkEntry, { kind: 'merge' }>;
type PredicateEntry = Extract<CrosswalkEntry, { kind: 'drop' }> & { predicate: NonNullable<Extract<CrosswalkEntry, { kind: 'drop' }>['predicate']> };

const entryRows = (entry: CrosswalkEntry): RowRef[] => ('rows' in entry ? entry.rows : 'row' in entry && entry.row !== undefined ? [entry.row] : []);
type RowRef = string | number;

export interface Crosswalk {
  entries: readonly CrosswalkEntry[];
  /** Resource → row reference → the entry that owns it. */
  byRow: ReadonlyMap<Resource, ReadonlyMap<RowRef, CrosswalkEntry>>;
}

/** Parses and indexes entries. Throws on a malformed entry, a row owned twice, or a merge whose primary is not one of its rows. */
export function buildCrosswalk(json: unknown): Crosswalk {
  const { entries } = CrosswalkFileSchema.parse(json);
  const byRow = new Map<Resource, Map<RowRef, CrosswalkEntry>>();
  for (const entry of entries) {
    if (entry.kind === 'merge' && !entry.rows.includes(entry.primary)) {
      throw new Error(`crosswalk merge for ${JSON.stringify(entry.target)}: primary ${entry.primary} is not one of its rows`);
    }
    if (entry.kind === 'merge' && new Set(entry.rows).size !== entry.rows.length) {
      throw new Error(`crosswalk merge for ${JSON.stringify(entry.target)}: duplicate row`);
    }
    const rows = byRow.get(entry.resource) ?? new Map<RowRef, CrosswalkEntry>();
    for (const row of entryRows(entry)) {
      if (rows.has(row)) throw new Error(`crosswalk: ${entry.resource} row ${row} appears in two entries`);
      rows.set(row, entry);
    }
    byRow.set(entry.resource, rows);
  }
  return { entries, byRow };
}

export async function loadCrosswalk(path: string): Promise<Crosswalk> {
  return buildCrosswalk(JSON.parse(await readFile(path, 'utf8')));
}

const predicateMatches = (p: PredicateEntry['predicate'], row: SourceRow): boolean => {
  if (row.id === undefined) return false;
  switch (p.op) {
    case '>': return row.id > p.value;
    case '>=': return row.id >= p.value;
    case '<': return row.id < p.value;
    default: return row.id <= p.value;
  }
};

const lookup = (cw: Crosswalk, res: Resource, row: SourceRow): CrosswalkEntry | undefined => {
  const rows = cw.byRow.get(res);
  return rows?.get(row.name) ?? (row.id === undefined ? undefined : rows?.get(row.id));
};

/** An entry keyed by numeric id names one row unambiguously, so it wins over an exact name match (the duplicate Roseli Berry rows). */
const idEntry = (cw: Crosswalk, res: Resource, row: SourceRow): CrosswalkEntry | undefined =>
  row.id === undefined ? undefined : cw.byRow.get(res)?.get(row.id);

const predicateFor = (cw: Crosswalk, res: Resource, row: SourceRow): PredicateEntry | undefined =>
  cw.entries.find((e): e is PredicateEntry => e.resource === res && e.kind === 'drop' && e.predicate !== undefined && predicateMatches(e.predicate, row));

const isPrimary = (entry: MergeEntry, row: SourceRow) => entry.primary === row.name || entry.primary === row.id;

/**
 * Resolves one PokeAPI row: exact match against `known` target IDs, else a crosswalk entry (spec 5.5).
 * There are no suffix rules and no fuzzy fallback.
 */
export function resolveRow(cw: Crosswalk, res: Resource, row: SourceRow, known: ReadonlySet<string>): Resolution {
  const keyed = idEntry(cw, res, row);
  if (!keyed && known.has(row.name)) return { kind: 'id', id: row.name, via: 'exact', primary: true };
  const entry = keyed ?? lookup(cw, res, row);
  if (entry) {
    switch (entry.kind) {
      case 'map': return { kind: 'id', id: entry.id, via: 'map', primary: true };
      case 'appearance': return { kind: 'appearance', forme: entry.forme, appearance: entry.appearance, via: 'appearance', primary: true };
      case 'split': return { kind: 'split', ids: entry.ids, ...(entry.spriteOwner ? { spriteOwner: entry.spriteOwner } : {}) };
      case 'merge': {
        const primary = isPrimary(entry, row);
        return typeof entry.target === 'string'
          ? { kind: 'id', id: entry.target, via: 'merge', primary }
          : { kind: 'appearance', forme: entry.target.forme, appearance: entry.target.appearance, via: 'merge', primary };
      }
      default: return { kind: 'drop', reason: entry.reason };
    }
  }
  const dropped = predicateFor(cw, res, row);
  return dropped ? { kind: 'drop', reason: dropped.reason } : { kind: 'unresolved' };
}

export interface CrosswalkCheckInput {
  /** Every PokeAPI row per resource. */
  rows: Partial<Record<Resource, readonly SourceRow[]>>;
  /** Target IDs per resource for exact matches. */
  known: Partial<Record<Resource, ReadonlySet<string>>>;
  /** Forme ID → appearance IDs, to check appearance and merge targets. */
  appearances?: ReadonlyMap<string, ReadonlySet<string>>;
  /** Every pkdex ID per resource, to check map, merge and split targets. */
  targets?: Partial<Record<Resource, ReadonlySet<string>>>;
}

/** Build errors for the crosswalk (spec 5.5 "Checks"). An empty list means the crosswalk is consistent with the sources. */
export function checkCrosswalk(cw: Crosswalk, input: CrosswalkCheckInput): string[] {
  const errors: string[] = [];
  const primaries = new Map<string, string>();
  const closed = new Set<Resource>(CLOSED_RESOURCES);
  for (const res of RESOURCES) {
    const rows = input.rows[res];
    if (!rows) continue;
    const known = input.known[res] ?? new Set<string>();
    const touched = new Set<CrosswalkEntry>();
    for (const row of rows) {
      const entry = lookup(cw, res, row) ?? predicateFor(cw, res, row);
      if (entry) touched.add(entry);
      if (entry && known.has(row.name) && !idEntry(cw, res, row)) errors.push(`crosswalk: ${res} row ${row.name} matches exactly and also has an entry`);
      const r = resolveRow(cw, res, row, known);
      if (r.kind === 'unresolved' && closed.has(res)) errors.push(`crosswalk: ${res} row ${row.name} has no match and no entry`);
      if ((r.kind === 'id' || r.kind === 'appearance') && r.primary) {
        const key = `${res}:${r.kind === 'id' ? r.id : `${r.forme}/${r.appearance}`}`;
        const prev = primaries.get(key);
        if (prev !== undefined && prev !== row.name) errors.push(`crosswalk: ${key} would take two PokeAPI source IDs (${prev}, ${row.name})`);
        primaries.set(key, row.name);
      }
    }
    for (const entry of cw.entries) {
      if (entry.resource === res && !touched.has(entry)) errors.push(`crosswalk: stale entry ${JSON.stringify(entryRows(entry).length ? entryRows(entry) : entry)} matches no ${res} row`);
    }
  }
  for (const entry of cw.entries) {
    const pairTarget = entry.kind === 'appearance' ? entry : entry.kind === 'merge' && typeof entry.target !== 'string' ? entry.target : undefined;
    if (pairTarget && input.appearances && !input.appearances.get(pairTarget.forme)?.has(pairTarget.appearance)) {
      errors.push(`crosswalk: target ${pairTarget.forme}/${pairTarget.appearance} is not an appearance`);
    }
    const ids = entry.kind === 'map' ? [entry.id] : entry.kind === 'split' ? entry.ids : entry.kind === 'merge' && typeof entry.target === 'string' ? [entry.target] : [];
    const targets = input.targets?.[entry.resource];
    for (const target of ids) if (targets && !targets.has(target)) errors.push(`crosswalk: ${entry.resource} target ${target} does not exist`);
    if (entry.kind === 'split' && entry.spriteOwner && !entry.ids.includes(entry.spriteOwner)) errors.push(`crosswalk: split spriteOwner ${entry.spriteOwner} is not one of its targets`);
  }
  return errors;
}
