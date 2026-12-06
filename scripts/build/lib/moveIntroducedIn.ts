import table from '../../../tables/move-introduced-in.json';

/** One entry of `tables/move-introduced-in.json`: moves whose `introducedIn` is the cited generation instead of `@pkmn`'s `gen`. */
export interface MoveIntroducedEntry {
  introducedIn: number;
  moves: readonly string[];
  source: string;
}

export const MOVE_INTRODUCED_IN: readonly MoveIntroducedEntry[] = table.entries;

/**
 * Move ID → `introducedIn` from the table. A move listed twice, an entry with no source, or a generation outside 1 to 9 throws.
 * The caller checks each entry against the move's `@pkmn` generation, so an entry `@pkmn` has since fixed fails as stale.
 */
export function introducedInOverrides(entries: readonly MoveIntroducedEntry[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const entry of entries) {
    if (!Number.isInteger(entry.introducedIn) || entry.introducedIn < 1 || entry.introducedIn > 9) throw new Error(`tables/move-introduced-in.json: introducedIn ${entry.introducedIn} is not a generation`);
    if (entry.source.trim() === '') throw new Error('tables/move-introduced-in.json: an entry has no source');
    for (const move of entry.moves) {
      if (out.has(move)) throw new Error(`tables/move-introduced-in.json lists ${move} twice`);
      out.set(move, entry.introducedIn);
    }
  }
  return out;
}
