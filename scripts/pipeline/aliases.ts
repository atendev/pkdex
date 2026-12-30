import type { Renames } from '../release/diff';
import { toId } from '../ids/toId';

interface Named {
  history?: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
}

/** The ID form of a spelling, or nothing for one with no ID form. */
const idOf = (name: string): string | undefined => {
  try {
    return toId(name);
  } catch {
    return undefined;
  }
};

/**
 * `aliases.json`: for each directory, the ID form of every older name in a record's history, where it names one record only and is
 * neither a current ID nor a renamed one.
 */
export function buildAliases(dirs: Readonly<Record<string, Readonly<Record<string, Named>>>>, renames: Renames): Renames {
  const out: Renames = {};
  for (const [dir, records] of Object.entries(dirs)) {
    const owners = new Map<string, Set<string>>();
    for (const [id, record] of Object.entries(records)) {
      for (const overlay of Object.values(record.history ?? {})) {
        const alias = typeof overlay.name === 'string' ? idOf(overlay.name) : undefined;
        if (alias === undefined || Object.hasOwn(records, alias) || Object.hasOwn(renames[dir] ?? {}, alias)) continue;
        owners.set(alias, (owners.get(alias) ?? new Set()).add(id));
      }
    }
    const rows = [...owners].filter(([, ids]) => ids.size === 1).map(([alias, ids]) => [alias, [...ids][0]!] as const).sort(([a], [b]) => (a < b ? -1 : 1));
    if (rows.length > 0) out[dir] = Object.fromEntries(rows);
  }
  return out;
}
