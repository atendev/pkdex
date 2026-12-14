import type { ZaTextport } from './zaTextport';

/** The id of the Bulbapedia page entry that holds the Legends: Z-A move list. */
export const ZA_MOVES_PAGE = 'legends-za-moves';

/** One base move of the Z-A table: its number, the power cell (null where it is a dash) and the cooldown. Plus and Rogue variant rows are not kept. */
export interface ZaMoveRow {
  num: number;
  power: number | null;
  cooldown: number;
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/**
 * The move list of Legends: Z-A: one table row per move and variant. A row has ten cells (number, name, power, duration, cooldown, wind-up, execution, and the three range cells), with the
 * type and category templates between the name and the power. Variant rows carry the base number plus 1000 (Plus Move) or 2000 (Rogue Mega Evolution boss); only rows under 1000 are read.
 * The power cell may carry a hit count ("30 ×5"), so its first integer is read, and a dash is no power.
 */
export function extractZaMoves(wikitext: string, where: string): ZaMoveRow[] {
  const out: ZaMoveRow[] = [];
  for (const chunk of wikitext.split(/\n\|-/)) {
    if (!chunk.includes('{{m|')) continue;
    const cells = chunk.split('\n').filter(line => line.startsWith('| ')).map(line => line.slice(2).trim());
    if (cells.length !== 10) fail(where, `a row has ${cells.length} cells, not 10`);
    const num = Number(cells[0]);
    if (!Number.isInteger(num) || num < 1) fail(where, `a row has the number ${JSON.stringify(cells[0])}`);
    if (num >= 1000) continue;
    const power = /^(\d+)/.exec(cells[2]!)?.[1];
    if (power === undefined && cells[2] !== '—') fail(where, `move ${num} has the power cell ${JSON.stringify(cells[2])}`);
    const cooldown = /^\d+$/.test(cells[4]!) ? Number(cells[4]) : fail(where, `move ${num} has the cooldown cell ${JSON.stringify(cells[4])}`);
    out.push({ num, power: power === undefined ? null : Number(power), cooldown });
  }
  if (out.length < 200) fail(where, `${out.length} base move rows read`);
  if (new Set(out.map(r => r.num)).size !== out.length) fail(where, 'lists a base move twice');
  return out;
}

export interface ZaCooldowns {
  /** The cooldown of each move number that ships one. */
  byNum: ReadonlyMap<number, number>;
  /** The move numbers whose power cell disagrees with the dump's. Such a row is not trusted, so its move ships no cooldown. */
  powerConflicts: number[];
}

/**
 * The cooldowns that ship. Bulbapedia is community-compiled, so a row counts only where its power agrees with the za-textport dump's power for the same move number (a placeholder
 * power of 0 or 1 reads as a dash). A move the dump has no row for ships none either, and the cooldown itself has no higher-tier check.
 */
export function zaCooldowns(rows: readonly ZaMoveRow[] | undefined, zat: Pick<ZaTextport, 'move'> | undefined): ZaCooldowns {
  const byNum = new Map<number, number>();
  const powerConflicts: number[] = [];
  for (const row of rows ?? []) {
    const dump = zat?.move(row.num);
    if (!dump) continue;
    if (dump.power !== row.power) { powerConflicts.push(row.num); continue; }
    byNum.set(row.num, row.cooldown);
  }
  return { byNum, powerConflicts };
}
