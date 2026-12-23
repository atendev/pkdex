import { toId } from '../ids/toId.ts';
import type { BulbapediaPage } from './bulbapediaSource';

/** The effort level a Pokémon starts a stat at, from the stat's IV: the lowest IV that gives the level. */
export interface InitialLevel {
  minIv: number;
  level: number;
}

/** One Grit item: the lowest and highest effort level of a stat it can be used on. Each use adds one level. */
export interface GritBand {
  item: string;
  minLevel: number;
  maxLevel: number;
}

export interface EffortLevelExtract {
  initial: InitialLevel[];
  grit: GritBand[];
  /** The stat formula multiplier of each effort level, from level 0. */
  multiplier: number[];
}

export interface GritExtract {
  grit: GritBand[];
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** The text of one section, from its heading to the next heading of the same or a higher level. */
function section(wikitext: string, heading: string, where: string): string {
  const start = wikitext.indexOf(`\n==${heading}==\n`);
  if (start < 0) return fail(where, `no section "${heading}"`);
  const body = wikitext.slice(start + heading.length + 5);
  const end = body.search(/\n==[^=]/);
  return end < 0 ? body : body.slice(0, end);
}

/** The tables of a text, each as its rows. A row is the text between two `|-` lines, without the header cells before the first one. */
function tables(text: string): string[][] {
  return [...text.matchAll(/\{\|([\s\S]*?)\n\|\}/g)].map(m => m[1]!.split(/\n\|-/).slice(1));
}

/** The cells of a row: every `|` or `||` separated value of its lines, without style attributes. */
function cells(row: string): string[] {
  return row.split('\n').filter(line => line.startsWith('|') && !line.startsWith('|-')).flatMap(line => line.slice(1).split('||')).map(c => c.replace(/^[^|[{]*\|(?!\|)/, '').trim()).filter(c => c !== '');
}

/** The IV bands of the first table of "Gaining effort levels": a single IV, `a to b`, or `Less than n`, each giving a level. The bands must tile the IVs from 0 to 31. */
function readInitial(rows: string[], where: string): InitialLevel[] {
  const out: InitialLevel[] = [];
  let expectedTop = 31;
  for (const row of rows) {
    const [iv, level, ...rest] = cells(row);
    if (iv === undefined || level === undefined || rest.length > 0 || !/^\d+$/.test(level)) return fail(where, `an initial effort level row is not an IV and a level: ${JSON.stringify(row.trim().slice(0, 40))}`);
    let min: number;
    let max: number;
    let m: RegExpExecArray | null;
    if ((m = /^(\d+)$/.exec(iv))) min = max = Number(m[1]);
    else if ((m = /^(\d+) to (\d+)$/.exec(iv))) [min, max] = [Number(m[1]), Number(m[2])] as [number, number];
    else if ((m = /^Less than (\d+)$/.exec(iv))) [min, max] = [0, Number(m[1]) - 1] as [number, number];
    else return fail(where, `an IV band of the initial effort level table is not understood: ${JSON.stringify(iv.slice(0, 30))}`);
    if (max !== expectedTop) fail(where, `the IV bands of the initial effort level table leave a gap or overlap at ${max}`);
    out.push({ minIv: min, level: Number(level) });
    expectedTop = min - 1;
  }
  if (out.length === 0 || expectedTop !== -1) fail(where, 'the IV bands of the initial effort level table do not reach IV 0');
  return out;
}

/**
 * The Grit items of a table: a row is a link to the item and then the lowest and highest level, or one level where a cell spans both columns (Grit Rock). The rows must
 * run from level 0 with no gap, each starting one level above the last.
 */
export function readGrit(table: string[], where: string): GritBand[] {
  const out: GritBand[] = [];
  for (const row of table) {
    const link = /\[\[(Grit [A-Za-z]+)\]\]/.exec(row);
    if (!link) continue;
    const after = row.slice(link.index + link[0].length).replace(/colspan\s*=\s*\d+/g, '');
    const levels = [...after.matchAll(/\b\d+\b/g)].map(m => Number(m[0]));
    if (levels.length < 1 || levels.length > 2) return fail(where, `${link[1]} has ${levels.length} levels, not 1 or 2`);
    out.push({ item: toId(link[1]!), minLevel: levels[0]!, maxLevel: levels[levels.length - 1]! });
  }
  if (out.length !== 4) fail(where, `${out.length} Grit items read, not 4`);
  out.forEach((band, i) => {
    if (band.minLevel > band.maxLevel) fail(where, `${band.item} starts above its last level`);
    if (band.minLevel !== (i === 0 ? 0 : out[i - 1]!.maxLevel + 1)) fail(where, `${band.item} does not start one level above the item before it`);
  });
  return out;
}

/** The multiplier of each effort level, from the "Effort Level / Multiplier" table. The levels must run from 0 with no gap. */
function readMultiplier(rows: string[], where: string): number[] {
  const out: number[] = [];
  for (const row of rows) {
    const [level, multiplier, ...rest] = cells(row);
    if (level === undefined || multiplier === undefined || rest.length > 0 || !/^\d+$/.test(level) || !/^\d+$/.test(multiplier)) return fail(where, `a multiplier row is not a level and a number: ${JSON.stringify(row.trim().slice(0, 40))}`);
    if (Number(level) !== out.length) fail(where, `the multiplier table skips level ${out.length}`);
    out.push(Number(multiplier));
  }
  return out;
}

/**
 * Reads the Effort level page of Legends: Arceus: the starting level by IV, the Grit bands and the multiplier of each level. The page's stat formula is not read as numbers, so
 * its shape is held by a phrase guard: a change stops the build, and the docs describe the formula (ticket 124).
 */
export function extractEffortLevel(wikitext: string, where: string): EffortLevelExtract {
  const gaining = tables(section(wikitext, 'Gaining effort levels', where));
  if (gaining.length !== 2) fail(where, `"Gaining effort levels" has ${gaining.length} tables, not 2`);
  const calculation = section(wikitext, 'Calculation', where);
  if (!/ELB &= \\frac\{ ?\\sqrt\{Base\} \\times Multiplier \+ Level ?\}\{2\.5\}/.test(calculation)) fail(where, 'the effort level bonus formula changed');
  if (!/directly added to the Pokémon's stat/.test(calculation)) fail(where, 'the effort level bonus is no longer added to the stat');
  if (!/HP &=[^\n]*\+ ELB/.test(calculation) || !/OtherStat &=[^\n]*\+ ELB/.test(calculation)) fail(where, 'the stat formulas no longer end in the effort level bonus');
  const [multiplier] = tables(calculation);
  if (multiplier === undefined) return fail(where, 'no multiplier table');
  const out = { initial: readInitial(gaining[0]!, where), grit: readGrit(gaining[1]!, where), multiplier: readMultiplier(multiplier, where) };
  if (out.multiplier.length !== 11) fail(where, `${out.multiplier.length} effort levels read, not 11 (0 to 10)`);
  return out;
}

/** Reads the "Types of grit" table of the Grit page. */
export function extractGrit(wikitext: string, where: string): GritExtract {
  const [table] = tables(section(wikitext, 'Types of grit', where));
  if (table === undefined) return fail(where, 'no table of Grit types');
  return { grit: readGrit(table, where) };
}

export interface EffortValuesExtract {
  /** The version groups whose game the page says still adds effort values after a battle. */
  gaining: string[];
}

/**
 * Reads the Effort values page's Generation VIII section for the one sentence that says Legends: Arceus still adds effort values after a battle. The sentence is matched
 * whole: once it is reworded or negated the list is empty, and `mechanics:arceus-effort-values` stops the build (ticket 155).
 */
export function extractEffortValues(wikitext: string, where: string): EffortValuesExtract {
  const [, after] = wikitext.split('\n===Generation VIII===\n');
  if (after === undefined) return fail(where, 'no section "Generation VIII"');
  const [body] = after.split(/\n===?[^=]/);
  return { gaining: /^In \{\{g\|Legends: Arceus\}\}, EVs can be gained from battles as usual\./m.test(body!) ? ['legends-arceus'] : [] };
}

/** The Effort level page: the effort levels of Legends: Arceus (ticket 124). */
export const EFFORT_LEVEL_PAGE: BulbapediaPage = { title: 'Effort level', version: 1, extract: extractEffortLevel };

/** The Grit page: its band table must equal the Effort level page's (ticket 124). */
export const GRIT_PAGE: BulbapediaPage = { title: 'Grit', version: 1, extract: extractGrit };

/** The Effort values page: whether Legends: Arceus still adds effort values, which the mechanics table cites (ticket 155). */
export const EFFORT_VALUES_PAGE: BulbapediaPage = { title: 'Effort values', version: 1, extract: extractEffortValues };
