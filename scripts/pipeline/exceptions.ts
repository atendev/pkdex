import { readdir, readFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';

/** One entry of an exceptions file (spec 12.4). */
export interface ExceptionEntry {
  key: string;
  reason: string;
  /** Date the entry was added, `YYYY-MM-DD`. */
  added: string;
  /** Only `history-conflicts` entries may carry it. Absent means `@pkmn` wins. */
  winner?: 'pokeapi';
}

export interface ExceptionLoadResult {
  /** Parsed entries, in file order. Malformed entries are left out and described in `errors`. */
  entries: ExceptionEntry[];
  /** Each one is an `error` finding for the build. */
  errors: string[];
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const nonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** Exceptions files whose entries may carry `winner`. */
const WINNER_FILES: ReadonlySet<string> = new Set(['history-conflicts']);

/**
 * Validates the parsed JSON of one exceptions file: `{ "entries": [{ "key", "reason", "added" }] }`.
 * A missing key or reason, a bad date, an unknown field or a duplicate key is an error.
 * `winner` is allowed only in `history-conflicts.json`, and its one value is `"pokeapi"`.
 */
export function parseExceptions(file: string, json: unknown): ExceptionLoadResult {
  const allowsWinner = WINNER_FILES.has(basename(file, '.json'));
  const errors: string[] = [];
  const entries: ExceptionEntry[] = [];
  if (!isPlainObject(json) || !Array.isArray(json.entries)) {
    return { entries, errors: [`${file}: expected an object with an "entries" array`] };
  }
  for (const extra of Object.keys(json).filter(k => k !== 'entries')) {
    errors.push(`${file}: unknown top-level field "${extra}"`);
  }
  const seen = new Set<string>();
  json.entries.forEach((raw, index) => {
    const where = `${file} entry ${index}`;
    if (!isPlainObject(raw)) {
      errors.push(`${where}: not an object`);
      return;
    }
    const before = errors.length;
    if (!nonEmptyString(raw.key)) errors.push(`${where}: missing "key"`);
    if (!nonEmptyString(raw.reason)) errors.push(`${where}${nonEmptyString(raw.key) ? ` (${raw.key})` : ''}: missing "reason"`);
    if (typeof raw.added !== 'string' || !DATE_PATTERN.test(raw.added) || Number.isNaN(Date.parse(raw.added))) {
      errors.push(`${where}${nonEmptyString(raw.key) ? ` (${raw.key})` : ''}: "added" must be a date like 2026-01-31`);
    }
    for (const extra of Object.keys(raw).filter(k => !['key', 'reason', 'added', ...(allowsWinner ? ['winner'] : [])].includes(k))) {
      errors.push(`${where}: unknown field "${extra}"`);
    }
    if (allowsWinner && 'winner' in raw && raw.winner !== 'pokeapi') {
      errors.push(`${where}${nonEmptyString(raw.key) ? ` (${raw.key})` : ''}: "winner" must be "pokeapi" when present`);
    }
    if (errors.length > before) return;
    const key = raw.key as string;
    if (seen.has(key)) {
      errors.push(`${where}: duplicate key "${key}"`);
      return;
    }
    seen.add(key);
    entries.push({ key, reason: raw.reason as string, added: raw.added as string, ...(raw.winner === 'pokeapi' ? { winner: 'pokeapi' as const } : {}) });
  });
  return { entries, errors };
}

/** The loaded entries of one check. Tracks which entries matched something so stale ones can be reported. */
export class ExceptionSet {
  private readonly byKey = new Map<string, ExceptionEntry>();
  private readonly used = new Set<string>();

  constructor(readonly check: string, entries: readonly ExceptionEntry[], readonly errors: readonly string[] = []) {
    for (const entry of entries) this.byKey.set(entry.key, entry);
  }

  /** True when `key` has an entry. Marks the entry as used. */
  allows(key: string): boolean {
    if (!this.byKey.has(key)) return false;
    this.used.add(key);
    return true;
  }

  entries(): ExceptionEntry[] {
    return [...this.byKey.values()];
  }

  get size(): number {
    return this.byKey.size;
  }

  /** Entries that nothing matched during the run. Each is a `report` finding. */
  stale(): ExceptionEntry[] {
    return [...this.byKey.values()].filter(entry => !this.used.has(entry.key));
  }
}

export const EXCEPTIONS_DIR = 'exceptions';

let session: Map<string, Promise<ExceptionSet>> | null = null;

/**
 * Within a build session every load of one file returns the same set, so an entry a step uses is not reported stale
 * by the gate's own copy. `runBuild` opens a session per run and closes it when the run ends.
 */
export function beginExceptionSession(): void {
  session = new Map();
}

export function endExceptionSession(): void {
  session = null;
}

/** Loads `<dir>/<check>.json`. A missing file means no exceptions. */
export function loadExceptions(check: string, dir = EXCEPTIONS_DIR): Promise<ExceptionSet> {
  if (!session) return readExceptions(check, dir);
  const file = join(resolve(dir), `${check}.json`);
  const cached = session.get(file) ?? readExceptions(check, dir);
  session.set(file, cached);
  return cached;
}

async function readExceptions(check: string, dir: string): Promise<ExceptionSet> {
  const file = join(dir, `${check}.json`);
  let text: string;
  try {
    text = await readFile(file, 'utf-8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return new ExceptionSet(check, []);
    throw err;
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (err) {
    return new ExceptionSet(check, [], [`${file}: invalid JSON (${(err as Error).message})`]);
  }
  const { entries, errors } = parseExceptions(file, json);
  return new ExceptionSet(check, entries, errors);
}

/** Loads every `<dir>/*.json`, one file per check, named after the check. A missing directory means none. */
export async function loadAllExceptions(dir = EXCEPTIONS_DIR): Promise<ExceptionSet[]> {
  let names: string[];
  try {
    names = (await readdir(dir)).filter(n => n.endsWith('.json')).sort();
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw err;
  }
  return Promise.all(names.map(n => loadExceptions(n.slice(0, -'.json'.length), dir)));
}
