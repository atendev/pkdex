import type { ZaTextport } from './zaTextport';

/** The id of the Bulbapedia page entry that holds the Legends: Z-A move list. */
export const ZA_MOVES_PAGE = 'legends-za-moves';

export type ZaVariant = 'base' | 'plus' | 'rogue';

/** One row of the Z-A table: the base move's number, the variant the row is, its power cell (null where it is a dash) and its cooldown. */
export interface ZaMoveRow {
  num: number;
  variant: ZaVariant;
  power: number | null;
  cooldown: number;
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

const VARIANTS: readonly ZaVariant[] = ['base', 'plus', 'rogue'];

/**
 * The move list of Legends: Z-A: one table row per move and variant. A row has ten cells (number, name, power, duration, cooldown, wind-up, execution, and the three range cells), with the
 * type and category templates between the name and the power. Variant rows carry the base number plus 1000 (Plus Move) or 2000 (Rogue Mega Evolution boss); the row keeps the base number and its variant.
 * The power cell may carry a hit count ("30 ×5"), so its first integer is read, and a dash is no power. A row the page repeats word for word is kept once; a repeat that differs fails.
 */
export function extractZaMoves(wikitext: string, where: string): ZaMoveRow[] {
  const out = new Map<string, ZaMoveRow>();
  for (const chunk of wikitext.split(/\n\|-/)) {
    if (!chunk.includes('{{m|')) continue;
    const cells = chunk.split('\n').filter(line => line.startsWith('| ')).map(line => line.slice(2).trim());
    if (cells.length !== 10) fail(where, `a row has ${cells.length} cells, not 10`);
    const table = Number(cells[0]);
    if (!Number.isInteger(table) || table < 1) fail(where, `a row has the number ${JSON.stringify(cells[0])}`);
    const variant = VARIANTS[Math.floor(table / 1000)] ?? fail(where, `row ${table} is not a base, Plus Move or Rogue row`);
    const num = table % 1000;
    if (num < 1) fail(where, `row ${table} has no base move number`);
    const power = /^(\d+)/.exec(cells[2]!)?.[1];
    if (power === undefined && cells[2] !== '—') fail(where, `move ${table} has the power cell ${JSON.stringify(cells[2])}`);
    const cooldown = /^\d+$/.test(cells[4]!) ? Number(cells[4]) : fail(where, `move ${table} has the cooldown cell ${JSON.stringify(cells[4])}`);
    const row: ZaMoveRow = { num, variant, power: power === undefined ? null : Number(power), cooldown };
    const key = `${variant}:${num}`;
    const seen = out.get(key);
    if (seen && (seen.power !== row.power || seen.cooldown !== row.cooldown)) fail(where, `lists row ${table} twice with different values`);
    out.set(key, row);
  }
  const rows = [...out.values()];
  const base = rows.filter(r => r.variant === 'base');
  if (base.length < 200) fail(where, `${base.length} base move rows read`);
  return rows;
}

export interface ZaCooldowns {
  /** The cooldown of each move number that ships one. */
  byNum: ReadonlyMap<number, number>;
  /** The move numbers whose power or cooldown cell disagrees with the dump's. Such a row is not trusted, so its move ships no cooldown. */
  conflicts: number[];
}

/**
 * The cooldowns that ship. Bulbapedia is community-compiled, so a row counts only where its power and cooldown agree with the za-textport dump's for the same move number (a placeholder
 * power of 0 or 1 reads as a dash). A move the dump has no row for ships none either.
 */
export function zaCooldowns(rows: readonly ZaMoveRow[] | undefined, zat: Pick<ZaTextport, 'move' | 'recast'> | undefined): ZaCooldowns {
  const byNum = new Map<number, number>();
  const conflicts: number[] = [];
  for (const row of rows ?? []) {
    if (row.variant !== 'base') continue;
    const dump = zat?.move(row.num);
    if (!dump) continue;
    if (dump.power !== row.power || zat!.recast(row.num) !== row.cooldown) { conflicts.push(row.num); continue; }
    byNum.set(row.num, row.cooldown);
  }
  return { byNum, conflicts };
}

/** A variant move's shipped values: its power (left out where it has none) and its cooldown. */
export interface ZaVariantValue {
  power?: number;
  cooldown: number;
}

export interface ZaVariants {
  /**
   * Each base move number the variant exists for in either source: the value where the page row's power agrees with the dump's variant row power, `null` where the sources disagree
   * or one has no row. A move absent from the map has no variant in either source.
   */
  plus: ReadonlyMap<number, ZaVariantValue | null>;
  rogue: ReadonlyMap<number, ZaVariantValue | null>;
}

/** Bulbapedia's Plus Move damage bonus on a neutral hit, as tenths over ten: its Plus Move power is the dump's variant row power times 12 over 10. */
const PLUS_PAGE_NUM = 12;
const PLUS_PAGE_DEN = 10;

const pageAgrees = (variant: 'plus' | 'rogue', pagePower: number | null, dumpPower: number | null): boolean => {
  if (pagePower === null || dumpPower === null) return pagePower === dumpPower;
  return variant === 'plus' ? pagePower * PLUS_PAGE_DEN === dumpPower * PLUS_PAGE_NUM : pagePower === dumpPower;
};

/**
 * The Plus Move and Rogue Mega Evolution values that ship. A variant ships only where its page row's power and cooldown agree with the za-textport dump's for the same variant row (a dump
 * power of 0 or 1 reads as a dash). A Rogue row agrees when the powers are equal. A Plus Move row agrees when the page's power is the dump's times
 * 1.2, the neutral bonus Bulbapedia states, and the shipped power is the dump's, without the bonus (ticket 150).
 */
export function zaVariants(rows: readonly ZaMoveRow[] | undefined, zat: Pick<ZaTextport, 'move' | 'moveNumbers' | 'recast'> | undefined): ZaVariants {
  const out = { plus: new Map<number, ZaVariantValue | null>(), rogue: new Map<number, ZaVariantValue | null>() };
  if (!zat) return out;
  const page = new Map((rows ?? []).filter(r => r.variant !== 'base').map(r => [`${r.variant}:${r.num}`, r]));
  for (const num of zat.moveNumbers()) {
    const dump = zat.move(num)!;
    for (const variant of ['plus', 'rogue'] as const) {
      const dumpPower = dump[variant === 'plus' ? 'plusPower' : 'roguePower'];
      const row = page.get(`${variant}:${num}`);
      if (dumpPower === undefined && !row) continue;
      const agrees = row !== undefined && dumpPower !== undefined && pageAgrees(variant, row.power, dumpPower) && zat.recast(num, variant) === row.cooldown;
      out[variant].set(num, agrees ? { ...(dumpPower === null ? {} : { power: dumpPower }), cooldown: row.cooldown } : null);
    }
  }
  return out;
}
