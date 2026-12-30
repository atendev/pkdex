import table from '../../tables/spectacular-effects.json';
import type { SpectacularMoveExtract } from '../history/bulbapediaBerryPages';

/** One Contest Spectacular effect. `spellings` lists the game's sentence as the wiki spells it, the first being the one that ships. */
export interface SpectacularEffectRow { appeal: number; jam: number; spellings: readonly string[] }

/** The number of a move's effect, its place in `tables/spectacular-effects.json` counted from 1. */
export function spectacularEffect(move: SpectacularMoveExtract, rows: readonly SpectacularEffectRow[] = table): number {
  const at = rows.findIndex(r => r.spellings.includes(move.text));
  const row = rows[at];
  if (!row) throw new Error(`contests: ${move.key} has an effect sentence that tables/spectacular-effects.json does not list`);
  if (move.appeal !== row.appeal || (move.jam !== undefined && move.jam !== row.jam)) {
    throw new Error(`contests: ${move.key} has ${move.appeal} and ${String(move.jam)} hearts, not the ${row.appeal} and ${row.jam} of its effect`);
  }
  return at + 1;
}
