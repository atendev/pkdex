import { isDeepStrictEqual } from 'node:util';
import { applyOverlay, type History } from '../../src/overlay.ts';
import { isMissing } from '../../src/missing.ts';
import { INDEX_FIELDS } from '../build/indexes';
import { resolveFields, type InterfaceDoc } from '../docs/records';
import { indexSchemas } from '../schema/indexes';
import type { Finding } from '../pipeline/report';
import { loadRecordTypes } from './history';

type Obj = Record<string, unknown>;
type Records = Readonly<Record<string, Obj>>;

export interface IndexCheckInput {
  /** The parsed JSON of a file of the data tree, or `undefined` when the tree has no such file. */
  read: (path: string) => unknown;
  formes: Records;
  moves: Records;
  abilities: Records;
  items: Records;
  versionGroups: readonly string[];
  records?: ReadonlyMap<string, InterfaceDoc>;
}

const MAX_REPORTED = 20;
const KINDS = [['formes', 'Forme'], ['moves', 'Move'], ['abilities', 'Ability'], ['items', 'Item']] as const;

const indexValue = (kind: string, field: string, value: unknown): unknown => {
  if (kind !== 'formes' || field !== 'abilities' || isMissing(value) || value === undefined) return value;
  const slots = value as Obj;
  return [...new Set(['0', '1', 'H', 'S'].map(slot => slots[slot]).filter(id => typeof id === 'string'))];
};

/**
 * `index:version-group`: each per-group index parses, and its sparse rows laid over the written snapshot index give every history
 * index field the value the record has in that group. A row or field that does not differ from the snapshot row fails.
 */
export function checkVersionGroupIndexes(input: IndexCheckInput): Finding[] {
  const { read, versionGroups } = input;
  const records = input.records ?? loadRecordTypes();
  const out: Finding[] = [];
  let count = 0;
  const fail = (message: string) => { if (++count <= MAX_REPORTED) out.push({ severity: 'error', check: 'index:version-group', message }); };
  const schema = indexSchemas().versionGroupIndex;

  const kinds = KINDS.map(([kind, record]) => {
    const rows = new Map(((read(`${kind}/index.json`) ?? []) as Obj[]).map(row => [row.id as string, row]));
    const fields = resolveFields(records as Map<string, InterfaceDoc>, record).filter(f => f.history && (f.name === 'name' || INDEX_FIELDS[kind]!.includes(f.name))).map(f => f.name);
    return { kind, rows, fields };
  });

  for (const vg of versionGroups) {
    const path = `indexes/version-groups/${vg}.json`;
    const file = read(path) as Record<string, Record<string, Obj>> | undefined;
    if (file === undefined) { fail(`${path} is missing`); continue; }
    const parsed = schema.safeParse(file);
    if (!parsed.success) {
      fail(`${path}: ${parsed.error.issues[0]!.path.join('.') || '(root)'}: ${parsed.error.issues[0]!.message}`);
      if (typeof file !== 'object' || file === null) continue;
    }
    for (const { kind, rows, fields } of kinds) {
      const sparse = file[kind] ?? {};
      for (const [id, record] of Object.entries(input[kind])) {
        const history = record.history as History | undefined;
        if (history === undefined || !Object.hasOwn(history, vg)) continue;
        const view = applyOverlay(record as Obj & { history?: History }, vg) as Obj;
        const hidden = kind === 'formes' ? (view.abilities as Obj | undefined)?.H : undefined;
        if (isMissing(hidden) && hidden.missing !== 'did-not-exist') fail(`${path}: formes "${id}" marks abilities.H ${hidden.missing}, and the ability list can only leave out a slot that did not exist`);
        const base = rows.get(id) ?? {};
        const row = { ...base, ...(Object.hasOwn(sparse, id) ? sparse[id] : {}) };
        for (const field of fields) {
          const expected = indexValue(kind, field, view[field]);
          if (!isDeepStrictEqual(row[field], expected)) fail(`${path}: ${kind} "${id}" reads ${field} ${JSON.stringify(row[field])}, and the record has ${JSON.stringify(expected)}`);
        }
      }
      for (const [id, row] of Object.entries(sparse)) {
        const record = Object.hasOwn(input[kind], id) ? input[kind][id]! : undefined;
        const base = rows.get(id);
        if (record === undefined || base === undefined) { fail(`${path}: ${kind} "${id}" is not in ${kind}/index.json`); continue; }
        if (!Object.hasOwn((record.history as History | undefined) ?? {}, vg)) { fail(`${path}: ${kind} "${id}" has a row, and its record has no overlay for the group`); continue; }
        for (const [field, value] of Object.entries(row)) {
          if (!fields.includes(field)) fail(`${path}: ${kind} "${id}" holds ${field}, which is not a history field`);
          else if (isDeepStrictEqual(value, base[field])) fail(`${path}: ${kind} "${id}" repeats the snapshot ${field}`);
        }
      }
    }
  }
  if (count > MAX_REPORTED) out.push({ severity: 'error', check: 'index:version-group', message: `${count - MAX_REPORTED} more index mismatches` });
  return out;
}

/** `index:item-holders`: the file parses and lists every `heldItems` row of every forme exactly once, and nothing else. */
export function checkItemHolders({ read, formes }: Pick<IndexCheckInput, 'read' | 'formes'>): Finding[] {
  const path = 'indexes/item-holders.json';
  const fail = (message: string): Finding => ({ severity: 'error', check: 'index:item-holders', message: `${path}: ${message}` });
  const file = read(path);
  if (file === undefined) return [fail('the file is missing')];
  const parsed = indexSchemas().itemHolders.safeParse(file);
  if (!parsed.success) return [fail(`${parsed.error.issues[0]!.path.join('.') || '(root)'}: ${parsed.error.issues[0]!.message}`)];

  const unlisted = new Map<string, number>();
  for (const [id, forme] of Object.entries(formes)) {
    for (const held of (forme.heldItems ?? []) as { item: string; game: string; rarity: number }[]) {
      const key = `${held.item} held by ${id} in ${held.game} at ${held.rarity}`;
      unlisted.set(key, (unlisted.get(key) ?? 0) + 1);
    }
  }
  const out: Finding[] = [];
  for (const [item, holders] of Object.entries(parsed.data)) {
    for (const [forme, game, rarity] of holders) {
      const key = `${item} held by ${forme} in ${game} at ${rarity}`;
      const left = unlisted.get(key) ?? 0;
      if (left === 0) out.push(fail(`${key} is on no forme record`));
      else unlisted.set(key, left - 1);
    }
  }
  for (const [key, left] of unlisted) if (left > 0) out.push(fail(`${key} is not listed`));
  return out.length > MAX_REPORTED ? [...out.slice(0, MAX_REPORTED), fail(`${out.length - MAX_REPORTED} more mismatches`)] : out;
}
