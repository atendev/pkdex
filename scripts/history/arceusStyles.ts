import type { ArceusReading } from './arceusEffects';
import type { BulbapediaData } from './bulbapediaSource';
import type { Serebii } from './serebii';
import { squash } from './serebiiSource';

/** The id of the Bulbapedia page entry that holds the Legends: Arceus move list. */
export const ARCEUS_MOVES_PAGE = 'legends-arceus-moves';

/**
 * One row of Bulbapedia's Legends: Arceus move list as the build keeps it: the effect reading of ticket 121 plus the power and accuracy cells (ticket 123). `power` is the Standard,
 * Agile and Strong power, `accuracy` the Standard and Agile accuracy (one shared column) and the Strong accuracy. A dash is `null`.
 */
export interface ArceusMoveRow extends ArceusReading {
  power: [number | null, number | null, number | null];
  accuracy: [number | null, number | null];
}

/** The id of the Bulbapedia page entry that holds the Legends: Arceus action time modifiers (ticket 142). */
export const ACTION_SPEED_PAGE = 'action-speed';

/**
 * One row of Bulbapedia's list of moves by action time modifier, as the build keeps it (ticket 142): the user's Regular, Agile and Strong modifiers, and the target's Regular/Strong
 * (one shared column) and Agile modifiers.
 */
export interface ActionTimeRow {
  key: string;
  user: [number, number, number];
  target: [number, number];
}

/**
 * What Serebii's move mastery page gives of the styles, per move: the Speed Value table of every move (ticket 142; 21 of the 177 moves list no target values) and, for a move that has
 * its Power & Accuracy table, the three power cells. 0 is none, and an accuracy of 101 never misses.
 */
export interface SerebiiStyleRow {
  key: string;
  power?: { agile: number; strong: number; strongAccuracy: number };
  speed?: { agile: number; standard: number; strong: number; target?: number; agileTarget?: number };
}

/** The shipped shape: `Move.styles`, as `MoveStyles` in `src/records.ts`. */
export interface MoveStyles {
  agile?: { power: number };
  strong?: { power?: number; accuracy: number | 'always' };
  actionTime: { user: { standard: number; agile: number; strong: number }; target?: { standard: number; agile: number } };
}

export type StyleAccuracy = number | 'always';

/** A power cell: digits, or a dash for none. */
export function powerCell(cell: string, where: string): number | null {
  if (cell === '—') return null;
  if (/^\d+$/.test(cell)) return Number(cell);
  throw new Error(`Bulbapedia ${where}: the power cell is ${JSON.stringify(cell)}`);
}

/** An accuracy cell: digits and a percent sign, or a dash for none. */
export function accuracyCell(cell: string, where: string): number | null {
  if (cell === '—') return null;
  const digits = /^(\d+)%$/.exec(cell)?.[1];
  if (digits === undefined) throw new Error(`Bulbapedia ${where}: the accuracy cell is ${JSON.stringify(cell)}`);
  return Number(digits);
}

/** A dash is an accuracy no move can miss with: pkdex ships it as `always`. */
const accuracyOf = (value: number | null): StyleAccuracy => value === null ? 'always' : value;

/** A signed whole number cell of an action time table. */
export function timeCell(cell: string, where: string): number {
  if (/^-?\d+$/.test(cell)) return Number(cell);
  throw new Error(`Bulbapedia ${where}: the action time cell is ${JSON.stringify(cell)}`);
}

export interface StyleReading {
  /** The styles the move ships, or `undefined` where the move has no style value that differs from the standard style's. */
  styles?: MoveStyles;
  /** Why the move's styles are not trusted, when they are not: a source disagrees with another or with the shipped power or accuracy. */
  conflict?: string;
}

/**
 * The style values of one Legends: Arceus move. Bulbapedia's row is read first and holds only where it agrees with the shipped values: its Standard power equals the shipped power and
 * its Standard/Agile accuracy equals the shipped accuracy. Where Serebii's mastery page has the move's Power & Accuracy table (every move that deals damage), its Agile power, Strong
 * power and Strong accuracy must equal Bulbapedia's too (a Strong accuracy of 0 is no value and is skipped). A status move has no Serebii table, so its Strong accuracy is Bulbapedia's alone.
 *
 * Agile ships its power; Strong ships its power where it has one and its accuracy always. Both are left out where the move has no style value that differs from the standard style's
 * (Swords Dance). The action times (ticket 142) ship for every move: Bulbapedia's row and Serebii's Speed Value table must agree on the user's three values and on the target's two, and a
 * move whose Serebii table has no target values (21 of the 177 moves) must read 0 and 0 on Bulbapedia and ships no `target`.
 */
export function readStyles(
  row: ArceusMoveRow | undefined, serebii: SerebiiStyleRow | undefined, shipped: { power?: unknown; accuracy: unknown }, time?: ActionTimeRow,
): StyleReading {
  if (!row) return { conflict: 'Bulbapedia lists no row' };
  const [std, agile, strong] = row.power;
  const [stdAccuracy, strongAccuracy] = [accuracyOf(row.accuracy[0]), accuracyOf(row.accuracy[1])];
  if ((std ?? undefined) !== shipped.power) return { conflict: `Bulbapedia's Standard power ${std} differs from the shipped ${String(shipped.power)}` };
  if (stdAccuracy !== shipped.accuracy) return { conflict: `Bulbapedia's Standard accuracy ${stdAccuracy} differs from the shipped ${String(shipped.accuracy)}` };
  if (!serebii?.power && shipped.power !== undefined) return { conflict: "Serebii's mastery page has no Power & Accuracy table for a damaging move" };
  if (serebii?.power) {
    const mastery = serebii.power;
    if ((agile ?? 0) !== mastery.agile) return { conflict: `Agile power ${agile} on Bulbapedia, ${mastery.agile} on Serebii` };
    if ((strong ?? 0) !== mastery.strong) return { conflict: `Strong power ${strong} on Bulbapedia, ${mastery.strong} on Serebii` };
    if (mastery.strongAccuracy !== 0 && accuracyOf(mastery.strongAccuracy === 101 ? null : mastery.strongAccuracy) !== strongAccuracy) {
      return { conflict: `Strong accuracy ${strongAccuracy} on Bulbapedia, ${mastery.strongAccuracy} on Serebii` };
    }
  }
  const actionTime = readActionTime(time, serebii?.speed);
  if (typeof actionTime === 'string') return { conflict: actionTime };
  const styles: MoveStyles = { actionTime };
  if (agile !== null) styles.agile = { power: agile };
  if (strong !== null || strongAccuracy !== stdAccuracy) styles.strong = { ...(strong === null ? {} : { power: strong }), accuracy: strongAccuracy };
  return { styles };
}

/** The action times of a move where Bulbapedia's row and Serebii's Speed Value table agree, else the reason they do not. */
function readActionTime(time: ActionTimeRow | undefined, speed: SerebiiStyleRow['speed']): NonNullable<MoveStyles['actionTime']> | string {
  if (!time) return 'Bulbapedia lists no action time row';
  if (!speed) return "Serebii's mastery page has no Speed Value table";
  const [standard, agile, strong] = time.user;
  if (standard !== speed.standard || agile !== speed.agile || strong !== speed.strong) {
    return `action time ${standard}, ${agile}, ${strong} on Bulbapedia, ${speed.standard}, ${speed.agile}, ${speed.strong} on Serebii`;
  }
  const [targetStandard, targetAgile] = time.target;
  const user = { standard, agile, strong };
  if (speed.target === undefined || speed.agileTarget === undefined) {
    if (targetStandard !== 0 || targetAgile !== 0) return `target action time ${targetStandard}, ${targetAgile} on Bulbapedia, none on Serebii`;
    return { user };
  }
  if (targetStandard !== speed.target || targetAgile !== speed.agileTarget) {
    return `target action time ${targetStandard}, ${targetAgile} on Bulbapedia, ${speed.target}, ${speed.agileTarget} on Serebii`;
  }
  return { user, target: { standard: targetStandard, agile: targetAgile } };
}

/**
 * The style values of a Legends: Arceus move (tickets 123 and 142), by move id: `readStyles` over Bulbapedia's rows, Serebii's mastery row and the shipped power and accuracy.
 * A move whose Serebii row cannot be trusted for this record (`serebii.arceus` is undefined) gets a conflict, and so does one Bulbapedia does not list.
 */
export function arceusStyles(
  serebii: Serebii | undefined, bulbapedia: BulbapediaData | undefined, id: string, shipped: { type?: unknown; category?: unknown },
): ReturnType<typeof readStyles> {
  const trusted = serebii?.arceus(id, shipped);
  if (!trusted) return { conflict: 'no Serebii row that fits the shipped type and category' };
  const rows = bulbapedia?.extracts[ARCEUS_MOVES_PAGE] as ArceusMoveRow[] | undefined;
  const key = squash(id);
  const times = bulbapedia?.extracts[ACTION_SPEED_PAGE] as ActionTimeRow[] | undefined;
  return readStyles(rows?.find(r => r.key === key), serebii?.styleRow(id), trusted, times?.find(r => r.key === key));
}
