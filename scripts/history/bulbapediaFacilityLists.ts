/**
 * Bulbapedia's battle facility pages: one row of a `lop/facility` table, or one `{{Pokémon}}` block, per set, and the tables of trainers. Names are kept as the page writes
 * them, for the build to join to IDs.
 */

import { templates } from './bulbapediaText';
import { plainText } from './bulbapediaTrainers';
import { wikiRows } from './wikiTable';

export interface FacilityListRow {
  /** The headings the row stands under, outermost first. */
  under: string[];
  dex: string;
  name: string;
  /** Empty where the page's item cell is empty. Absent in a layout without the cell. */
  item?: string;
  ability?: string;
  moves: string[];
  nature?: string;
  level?: string;
  gender?: string;
  /** HP, Attack, Defense, Special Attack, Special Defense and Speed; an empty cell is `null`. */
  evs?: (number | null)[];
  stats?: number[];
  effort?: (number | null)[];
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** The text under each heading, with the headings it stands under. */
export function sections(wikitext: string): { under: string[]; text: string }[] {
  const parts = wikitext.split(/^(={2,6})[ \t]*(.+?)[ \t]*\1[ \t]*$/m);
  const open: { level: number; title: string }[] = [];
  const out = [{ under: [] as string[], text: parts[0]! }];
  for (let i = 1; i < parts.length; i += 3) {
    const level = parts[i]!.length;
    while (open.length > 0 && open.at(-1)!.level >= level) open.pop();
    open.push({ level, title: plainText(parts[i + 1]!) });
    out.push({ under: open.map(h => h.title), text: parts[i + 2]! });
  }
  return out;
}

const number = (cell: string, where: string): number | null => {
  const text = plainText(cell);
  if (text === '') return null;
  if (!/^\d+$/.test(text)) fail(where, `${JSON.stringify(cell)} is no number`);
  return Number(text);
};

const moveNames = (cells: readonly string[]): string[] => cells.filter((_, i) => i % 2 === 0).map(plainText).filter(Boolean);

/** The rows of the `lop/facility` tables, in the Generation III to VIII, Brilliant Diamond and Shining Pearl, and Legends: Arceus layouts. */
export function facilityRows(wikitext: string, where: string): FacilityListRow[] {
  return sections(wikitext).flatMap(({ under, text }) => [...text.matchAll(/\{\{[Ll]op\/facility(8|LA)?\|/g)].map(start => {
    const [args] = templates(text.slice(start.index), /^\{\{[Ll]op\/facility(?:8|LA)?\|/g);
    const cells = args!.filter(a => !/^\s*[\w ]+=/.test(a));
    const layout = start[1];
    const at = `${where} ${JSON.stringify(cells.slice(0, 2).join(' '))}`;
    if (cells.length < 17) fail(at, `${cells.length} cells`);
    const [dex, name] = [cells[0]!.trim(), plainText(cells[1]!)];
    const six = (from: number) => Array.from({ length: 6 }, (_, i) => number(cells[from + i] ?? '', at));
    if (layout === '8') {
      return { under, dex, name, ability: plainText(cells[2]!), item: plainText(cells[3]!), moves: moveNames(cells.slice(4, 12)), stats: six(12) as number[] };
    }
    if (layout === 'LA') {
      return { under, dex, name, level: plainText(cells[2]!), moves: moveNames(cells.slice(3, 11)), nature: plainText(cells[11]!), effort: six(12) };
    }
    return { under, dex, name, item: plainText(cells[2]!), moves: moveNames(cells.slice(3, 11)), nature: plainText(cells[11]!), evs: six(12) };
  }));
}

const named = (args: readonly string[]) => new Map(args.flatMap(arg => {
  const at = arg.indexOf('=');
  return at < 0 ? [] : [[arg.slice(0, at).trim(), arg.slice(at + 1).trim()] as const];
}));

/** The `{{Pokémon}}` blocks: the Crystal Battle Tower, and the wild Pokémon of the Battle Pyramid and Battle Pike. A level is the page's text, which may name a range. */
export function facilityBlocks(wikitext: string, where: string): FacilityListRow[] {
  return sections(wikitext).flatMap(({ under, text }) => templates(text, /\{\{Pokémon(?=\s*\|)/g).map(args => {
    const values = named(args);
    const dex = values.get('ndex') ?? fail(where, 'a Pokémon block with no number');
    const get = (key: string) => {
      const value = values.get(key);
      return value === undefined || value === '' ? undefined : value;
    };
    const name = plainText(values.get('pokemon') ?? '');
    const [held, ability, gender, level] = [get('held'), get('ability'), get('gender'), get('level')];
    return {
      under, dex, name,
      ...(held !== undefined && { item: plainText(held) }),
      ...(ability !== undefined && { ability: plainText(ability) }),
      ...(gender !== undefined && { gender }),
      ...(level !== undefined && { level }),
      moves: [1, 2, 3, 4].flatMap(n => get(`move${n}`) ?? []).map(plainText),
    };
  }));
}

export interface FacilityTableRow {
  /** Each cell down to what a reader sees. */
  cells: string[];
  /** The page each cell's first link names, with its anchor. */
  links: (string | undefined)[];
}

export interface FacilityTable {
  under: string[];
  /** The label of each column, from the lowest header row that covers it. */
  columns: string[];
  rows: FacilityTableRow[];
}

/** The trainer tables: every table whose rows name a `{{tc}}` class. A tick is written as a header cell, so header and data cells are read alike. */
export function facilityTables(wikitext: string): FacilityTable[] {
  return sections(wikitext).flatMap(({ under, text }) => [...text.matchAll(/^\{\|[\s\S]*?^\|\}/gm)].flatMap(([table]) => {
    const rows = wikiRows(table.replace(/<!--[\s\S]*?-->/g, '').replace(/^!(.*)$/gm, (_, line: string) => `|${line.replaceAll('!!', '||')}`).replace(/^\|-.*$/gm, '|-'));
    const first = rows.findIndex(row => row.some(cell => cell.includes('{{tc|')));
    if (first < 0) return [];
    const header = rows.slice(0, first);
    const width = Math.max(...rows.map(row => row.length));
    return [{
      under,
      columns: Array.from({ length: width }, (_, i) => plainText(header.findLast(row => row[i] !== undefined)?.[i] ?? '')),
      rows: rows.slice(first).filter(row => row.some(cell => plainText(cell) !== '')).map(row => ({
        cells: row.map(plainText),
        links: row.map(cell => /\[\[([^\]|]+)/.exec(cell)?.[1]!.trim()),
      })),
    }];
  }));
}
