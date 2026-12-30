import { resolveFields, type FieldDoc, type InterfaceDoc } from '../docs/records';
import { classifyTypeChange, expandAliases, referencedNames } from './types';

type Json = unknown;
export type Renames = Record<string, Record<string, string>>;
export type IdLists = Record<string, string[]>;

/** Files the no-change check ignores: `meta.json` holds the new version and `manifest.json` lists its hash. */
export const VOLATILE_FILES: readonly string[] = ['meta.json', 'manifest.json'];

const byKey = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const sorted = (xs: Iterable<string>) => [...new Set(xs)].sort(byKey);

/** `species/pikachu.json` becomes `species/*.json`. `index.json` and the single files under `indexes/` stay literal. */
export function pathPattern(path: string): string {
  const parts = path.split('/');
  const file = parts[parts.length - 1]!;
  if (parts.length === 1 || file === 'index.json') return path;
  if ((parts[0] === 'indexes' || parts[0] === 'conquest' || parts[0] === 'competitive') && parts.length === 2) return path;
  if (parts[0] === 'cap' && parts[1] === 'indexes') return path;
  return `${[...parts.slice(0, -1), '*.json'].join('/')}`;
}

export const pathPatterns = (paths: Iterable<string>): string[] => sorted([...paths].map(pathPattern));

/** Entity type of a data path: the directory (or file stem) it lives under. Indexes and bookkeeping files have none. */
export function typeOfPath(path: string): string | null {
  const parts = path.split('/');
  if (parts[0] === 'indexes' || (parts[0] === 'cap' && parts[1] === 'indexes')) return null;
  if (parts.length === 1) {
    const stem = path.replace(/\.json$/, '');
    return path.endsWith('.json') && !['meta', 'manifest', 'renames', 'machines'].includes(stem) ? stem : null;
  }
  return parts[0]!;
}

/** A numbered part of the Draft Factory matchups. Its number is no ID, and how many there are can change between releases. */
const isDraftPart = (path: string) => /\/draft-factory\/\d+\.json$/.test(path);

/**
 * Sorted ID list per type. Per-ID directories give their file stems (minus `index`). A root single file, or an `index.json` whose directory holds no per-ID files, gives the keys of its object or the `id` of each row.
 */
export function collectIds(paths: readonly string[], readJson: (path: string) => Json): IdLists {
  const sets = new Map<string, Set<string>>();
  const add = (type: string, id: string) => { (sets.get(type) ?? sets.set(type, new Set()).get(type)!).add(id); };
  const perId = paths.filter(p => p.includes('/') && !p.endsWith('/index.json'));
  const hasFiles = new Set(perId.map(p => p.split('/')[0]!));
  const dirOf = (p: string) => p.slice(0, p.lastIndexOf('/'));
  const fileDirs = new Set(perId.map(dirOf));
  const addRows = (type: string, value: Json, prefix = '') => {
    if (Array.isArray(value)) for (const row of value) { const id = (row as { id?: unknown } | null)?.id; if (typeof id === 'string') add(type, prefix + id); }
    else if (value && typeof value === 'object') for (const key of Object.keys(value)) add(type, prefix + key);
  };
  for (const path of paths) {
    const type = typeOfPath(path);
    if (!type || isDraftPart(path)) continue;
    const parts = path.split('/');
    if (type === 'conquest' && parts.length === 2) {
      // Conquest's single files hold records by key; the moves file holds them under `moves`.
      const value = readJson(path) as Record<string, Json>;
      const file = parts[1]!.replace(/\.json$/, '');
      addRows(type, Object.fromEntries(Object.entries((file === 'moves' ? value.moves ?? {} : value) as object).map(([key, v]) => [`${file}/${key}`, v])) as Json);
    } else if (parts.length > 1) {
      const stem = parts[parts.length - 1]!.replace(/\.json$/, '');
      if (stem !== 'index') add(type, parts.slice(1, -1).concat(stem).join('/'));
      else if (parts.length === 2 && !hasFiles.has(type)) addRows(type, readJson(path));
      else if (type === 'cap' && !fileDirs.has(dirOf(path))) addRows(type, readJson(path), `${parts[1]}/`);
    } else {
      addRows(type, readJson(path));
    }
  }
  return Object.fromEntries([...sets.entries()].sort(([a], [b]) => byKey(a, b)).map(([k, v]) => [k, sorted(v)]));
}

export interface IdDiff {
  added: Record<string, string[]>;
  /** Removed IDs with no renames entry, which are breaking. */
  unlisted: Record<string, string[]>;
  /** Removed IDs a new renames entry covers. */
  renamed: { type: string; from: string; to: string }[];
  /** Entries the baseline's table had that the new one lacks, which are breaking. */
  removedEntries: { type: string; from: string }[];
}

export function diffIds(base: IdLists, next: IdLists, baseRenames: Renames, nextRenames: Renames): IdDiff {
  const diff: IdDiff = { added: {}, unlisted: {}, renamed: [], removedEntries: [] };
  for (const type of sorted([...Object.keys(base), ...Object.keys(next)])) {
    const before = new Set(base[type] ?? []);
    const after = new Set(next[type] ?? []);
    const added = [...after].filter(id => !before.has(id)).sort(byKey);
    if (added.length) diff.added[type] = added;
    for (const id of [...before].filter(i => !after.has(i)).sort(byKey)) {
      const to = nextRenames[type]?.[id];
      if (to !== undefined) diff.renamed.push({ type, from: id, to });
      else (diff.unlisted[type] ??= []).push(id);
    }
  }
  for (const type of sorted(Object.keys(baseRenames))) {
    for (const from of sorted(Object.keys(baseRenames[type]!))) {
      if (nextRenames[type]?.[from] === undefined) diff.removedEntries.push({ type, from });
    }
  }
  return diff;
}

export interface FileDiff {
  /** Baseline paths missing from the new build, minus per-ID files whose key is a covered renamed ID. */
  removedPaths: string[];
  added: string[];
  removed: string[];
  changed: string[];
  /** Count of added, removed and changed files per type directory. */
  perType: Record<string, number>;
  /** True when every file except the volatile ones matches the baseline. */
  identical: boolean;
}

export function diffFiles(base: Record<string, string>, next: Record<string, string>, coveredIds: ReadonlySet<string> = new Set()): FileDiff {
  const skip = (p: string) => VOLATILE_FILES.includes(p);
  const added = Object.keys(next).filter(p => !(p in base) && !skip(p)).sort(byKey);
  const removed = Object.keys(base).filter(p => !(p in next) && !skip(p)).sort(byKey);
  const changed = Object.keys(next).filter(p => p in base && base[p] !== next[p] && !skip(p)).sort(byKey);
  const removedPaths = removed.filter(p => {
    if (isDraftPart(p)) return false;
    if (pathPattern(p) === p) return true;
    const stem = p.split('/').pop()!.replace(/\.json$/, '');
    return !coveredIds.has(stem);
  });
  const perType: Record<string, number> = {};
  for (const p of [...added, ...removed, ...changed]) {
    const key = p.includes('/') ? p.split('/')[0]! : p.replace(/\.json$/, '');
    perType[key] = (perType[key] ?? 0) + 1;
  }
  return { removedPaths, added, removed, changed, perType, identical: added.length + removed.length + changed.length === 0 };
}

export interface Fingerprint {
  schemaVersion: number;
  /** Path patterns of the data tree. */
  paths: string[];
  /** Each record interface with its fields' types and optionality. */
  entities: Record<string, Record<string, { type: string; optional: boolean }>>;
}

export function deriveFingerprint(schemaVersion: number, paths: Iterable<string>, records: ReadonlyMap<string, readonly FieldDoc[]>): Fingerprint {
  const entities: Fingerprint['entities'] = {};
  for (const name of [...records.keys()].sort(byKey)) {
    entities[name] = Object.fromEntries([...records.get(name)!].sort((a, b) => byKey(a.name, b.name)).map(f => [f.name, { type: f.type, optional: f.optional }]));
  }
  return { schemaVersion, paths: pathPatterns(paths), entities };
}

/** Every interface a root reaches through field types or `extends`, following aliases. A root may itself be an alias. */
function reachableInterfaces(all: ReadonlyMap<string, InterfaceDoc>, aliases: ReadonlyMap<string, string>, roots: readonly string[]): Set<string> {
  const interfaces = new Set<string>();
  const seen = new Set<string>();
  const queue = [...roots];
  while (queue.length > 0) {
    const name = queue.shift()!;
    if (seen.has(name)) continue;
    seen.add(name);
    const alias = aliases.get(name);
    if (all.has(name)) {
      interfaces.add(name);
      queue.push(...all.get(name)!.extends);
      for (const f of resolveFields(all as Map<string, InterfaceDoc>, name)) queue.push(...referencedNames(f.type));
    } else if (alias !== undefined) {
      queue.push(...referencedNames(alias));
    } else if (roots.includes(name)) {
      throw new Error(`unknown record type ${name}`);
    }
  }
  return interfaces;
}

/**
 * The records the fingerprint covers: every interface reachable from a root, plus every interface with a `@source` field, such as an index record no page roots. Field types come with aliases expanded.
 */
export function fingerprintRecords(all: ReadonlyMap<string, InterfaceDoc>, aliases: ReadonlyMap<string, string>, roots: readonly string[]): Map<string, FieldDoc[]> {
  const names = reachableInterfaces(all, aliases, roots);
  for (const name of all.keys()) {
    if (names.has(name)) continue;
    try {
      if (resolveFields(all as Map<string, InterfaceDoc>, name).some(f => f.sources.length > 0)) names.add(name);
    } catch { /* extends a type declared elsewhere, so it is not a data record */ }
  }
  return new Map([...names].map(name => [name, resolveFields(all as Map<string, InterfaceDoc>, name).map(f => ({ ...f, type: expandAliases(f.type, aliases) }))]));
}

export interface FingerprintDiff { breaking: string[]; additive: string[] }

export function diffFingerprint(base: Fingerprint, next: Fingerprint): FingerprintDiff {
  const out: FingerprintDiff = { breaking: [], additive: [] };
  const nextPaths = new Set(next.paths);
  const basePaths = new Set(base.paths);
  for (const p of base.paths) if (!nextPaths.has(p)) out.breaking.push(`path ${p} was removed`);
  for (const p of next.paths) if (!basePaths.has(p)) out.additive.push(`path ${p} was added`);
  for (const name of sorted([...Object.keys(base.entities), ...Object.keys(next.entities)])) {
    const before = base.entities[name];
    const after = next.entities[name];
    if (!after) { out.breaking.push(`record ${name} was removed`); continue; }
    if (!before) { out.additive.push(`record ${name} was added`); continue; }
    for (const field of sorted([...Object.keys(before), ...Object.keys(after)])) {
      const a = before[field];
      const b = after[field];
      if (!b) { out.breaking.push(`${name}.${field} was removed`); continue; }
      if (!a) { out.additive.push(`${name}.${field} was added`); continue; }
      const change = classifyTypeChange(a.type, b.type);
      if (change === 'widened') out.additive.push(`${name}.${field} widened from ${a.type} to ${b.type}`);
      else if (change === 'narrowed') out.breaking.push(`${name}.${field} narrowed from ${a.type} to ${b.type}`);
      else if (change === 'retyped') out.breaking.push(`${name}.${field} changed type from ${a.type} to ${b.type}`);
      if (!a.optional && b.optional) out.breaking.push(`${name}.${field} became optional`);
      else if (a.optional && !b.optional) out.additive.push(`${name}.${field} became required`);
    }
  }
  return out;
}

const COMMENT = /^(\/\*\*|\/\*|\*|\*\/|\/\/(?! =====))/;
const FILE_HEADER = /^\/\/ ===== (.+) =====$/;

/** Line counts of an API report, keyed by file section and line. */
function apiLines(text: string): Map<string, number> {
  const out = new Map<string, number>();
  let file = '';
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line === '' || COMMENT.test(line)) continue;
    file = FILE_HEADER.exec(line)?.[1] ?? file;
    const key = `${file}\0${line}`;
    out.set(key, (out.get(key) ?? 0) + 1);
  }
  return out;
}

const surplus = (a: Map<string, number>, b: Map<string, number>) =>
  [...a].flatMap(([key, count]) => Array<string>(Math.max(0, count - (b.get(key) ?? 0))).fill(key.slice(key.indexOf('\0') + 1))).sort(byKey);

/** Declaration lines the baseline report has more of than the new one (a removed or changed export), and the reverse, counted per file. */
export function diffApi(base: string, next: string): { removed: string[]; added: string[] } {
  const a = apiLines(base);
  const b = apiLines(next);
  return { removed: surplus(a, b), added: surplus(b, a) };
}
