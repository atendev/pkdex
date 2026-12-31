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
  /** The caption of the team's table. */
  team?: string;
  moves: string[];
  nature?: string;
  level?: string;
  /** A wild Pokémon's levels, one for each rule the page states. */
  levels?: FacilityLevel[];
  /** The trainers whose sets the heading over the row lists, by the heading's anchors. */
  trainers?: string[];
  gender?: string;
  /** HP, Attack, Defense, Special Attack, Special Defense and Speed; an empty cell is `null`. */
  evs?: (number | null)[];
  stats?: number[];
  effort?: (number | null)[];
}

export interface FacilityLevel {
  /** The level or range the page shows. */
  shown: string;
  /** How far below the player's highest level it is, and the level it never goes under. */
  below?: { min: number; max: number; floor: number };
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** The text under each heading, with the headings it stands under. */
export function sections(wikitext: string): { under: string[]; anchors: string[]; text: string }[] {
  // One page has a stray quote before a heading.
  const parts = wikitext.split(/^"?(={2,6})[ \t]*(.+?)[ \t]*\1[ \t]*$/m);
  const open: { level: number; title: string }[] = [];
  const out = [{ under: [] as string[], anchors: [] as string[], text: parts[0]! }];
  for (let i = 1; i < parts.length; i += 3) {
    const level = parts[i]!.length;
    while (open.length > 0 && open.at(-1)!.level >= level) open.pop();
    // An anchor stands on the heading's line, just above the heading, or first under it.
    const around = [/(?:\{\{anchor\|[^}]*\}\}\s*)+$/i.exec(parts[i - 1]!)?.[0], parts[i + 1]!, /^"?\s*(?:\{\{anchor\|[^}]*\}\}\s*)+/i.exec(parts[i + 2]!)?.[0]];
    const anchors = [...around.join(' ').matchAll(/\{\{anchor\|([^}|]+)\}\}/gi)].map(m => m[1]!.trim());
    open.push({ level, title: plainText(parts[i + 1]!.replace(/\{\{anchor\|[^}]*\}\}/gi, '')) });
    out.push({ under: open.map(h => h.title), anchors, text: parts[i + 2]! });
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
  return sections(wikitext).flatMap(({ under, anchors, text }) => [...text.matchAll(/\{\{[Ll]op\/facility(8|LA)?\|/g)].map(start => {
    const [args] = templates(text.slice(start.index), /^\{\{[Ll]op\/facility(?:8|LA)?\|/g);
    const cells = args!.filter(a => !/^\s*[\w ]+=/.test(a));
    const layout = start[1];
    const at = `${where} ${JSON.stringify(cells.slice(0, 2).join(' '))}`;
    if (cells.length < 17) fail(at, `${cells.length} cells`);
    const [dex, name] = [cells[0]!.trim(), plainText(cells[1]!)];
    // A heading that lists trainers is their names over again, and may be long.
    const headed = anchors.length > 0 ? { under: under.slice(0, -1), trainers: anchors } : { under };
    const six = (from: number) => Array.from({ length: 6 }, (_, i) => number(cells[from + i] ?? '', at));
    if (layout === '8') {
      // A page of one class's teams names each team over its table.
      const caption = [...text.slice(0, start.index).matchAll(/^!\s*colspan=.?18[^|]*\|(.+)$/gm)].at(-1)?.[1];
      return { ...headed, ...(caption && { team: plainText(caption) }), dex, name, ability: plainText(cells[2]!), item: plainText(cells[3]!), moves: moveNames(cells.slice(4, 12)), stats: six(12) as number[] };
    }
    if (layout === 'LA') {
      return { ...headed, dex, name, level: plainText(cells[2]!), moves: moveNames(cells.slice(3, 11)), nature: plainText(cells[11]!), effort: six(12) };
    }
    return { ...headed, dex, name, item: plainText(cells[2]!), moves: moveNames(cells.slice(3, 11)), nature: plainText(cells[11]!), evs: six(12) };
  }));
}

const named = (args: readonly string[]) => new Map(args.flatMap(arg => {
  const at = arg.indexOf('=');
  return at < 0 ? [] : [[arg.slice(0, at).trim(), arg.slice(at + 1).trim()] as const];
}));

function wildLevels(cell: string, where: string): FacilityLevel[] {
  return [...cell.matchAll(/\{\{tt\|([\d-]+)\|([^}]*)\}\}/g)].map(([, shown, why]) => {
    if (!why!.includes('lower than')) return { shown: shown! };
    const told = /(?:between (\d+) and (\d+)|(\d+)) lower than .* no lower than (\d+)/.exec(why!) ?? fail(where, `${JSON.stringify(why)} states no level rule`);
    const [a, b] = [Number(told[1] ?? told[3]), Number(told[2] ?? told[3])];
    return { shown: shown!, below: { min: Math.min(a, b), max: Math.max(a, b), floor: Number(told[4]) } };
  });
}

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
      ...(level !== undefined && (level.includes('{{') ? { levels: wildLevels(level, where) } : { level })),
      ...(held !== undefined && { item: plainText(held) }),
      ...(ability !== undefined && { ability: plainText(ability) }),
      ...(gender !== undefined && { gender }),
      moves: [1, 2, 3, 4].flatMap(n => get(`move${n}`) ?? []).map(plainText),
    };
  }));
}

/** The Battle Pyramid's item tables: the chances of floors 1 to 7 and of Pickup, and ten item names for each round the page lists. */
export interface PyramidItemTables {
  floors: number[][];
  pickup: number[];
  rounds: string[][];
}

export function pyramidItemTables(wikitext: string, where: string): PyramidItemTables {
  const items = sections(wikitext).find(s => s.under.at(-1) === 'Items')?.text ?? fail(where, 'has no Items section');
  const out: PyramidItemTables = { floors: [], pickup: [], rounds: [] };
  for (const row of items.split(/^\|-.*$/m)) {
    const bags = [...row.matchAll(/\{\{Bag3\|([^}|]+)[^}]*\}\}/g)].map(m => m[1]!.trim().replace('. ', '.'));
    if (bags.length === 10) out.rounds.push(bags);
    // A cell's style may hold a template, whose pipe is no cell border.
    const numbers = [...row.replace(/\{\{[^{}]*\}\}/g, '').matchAll(/^\|(?:[^|\n]*\|)? *(\d+) *$/gm)].map(m => Number(m[1]));
    const label = /^!.*\| *(Floor \d|.*Pickup.*?) *$/m.exec(row.replace(/\{\{[^{}]*\}\}/g, ''))?.[1];
    if (!label || numbers.length !== 10) continue;
    if (label.startsWith('Floor')) out.floors.push(numbers);
    else out.pickup = numbers;
  }
  if (out.floors.length !== 7 || out.pickup.length !== 10 || out.rounds.length < 20) fail(where, `has ${out.floors.length} floor rows and ${out.rounds.length} rounds of items`);
  return out;
}

export interface FacilityApprenticeRow {
  class: string;
  name: string;
  /** The National Pokédex numbers of the Pokémon they may ask about. */
  dex: string[];
}

/** The apprentice boxes: a header cell of sprite, class and name, then one `{{MSP/3}}` per Pokémon. */
export function facilityApprentices(wikitext: string): FacilityApprenticeRow[] {
  return [...wikitext.matchAll(/^\{\|[\s\S]*?^\|\}/gm)].flatMap(([table]) => {
    const dex = [...table.matchAll(/\{\{MSP\/3\|(\w+)\|/g)].map(m => m[1]!);
    const header = /^!.*\]\]<br>([^<\n]+)<br>([^<|\n]+)$/m.exec(table);
    return dex.length > 0 && header ? [{ class: plainText(header[1]!), name: plainText(header[2]!), dex }] : [];
  });
}

export interface FacilityTableRow {
  /** Each cell down to what a reader sees. */
  cells: string[];
  /** The anchor of each cell's first link, which names the trainer's heading on the page of their sets. */
  anchors: (string | undefined)[];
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
        cells: row.map(cell => plainText(cell).replace(/^Capable of Dynamaxing /, '')),
        anchors: row.map(cell => /\[\[[^\]|#]+#([^\]|]+)/.exec(cell)?.[1]!.trim()),
      })),
    }];
  }));
}
