/**
 * The tables of the Pokémon-Amie Décor list, minigame and Poké Puff pages (ticket 036): names, numbers and the games' own rating titles.
 * The pages' own writing is not taken.
 */
import { toId } from '../ids/toId';
import type { BulbapediaPage } from './bulbapediaSource';

export type DecorKind = 'wallpaper' | 'cushions-1' | 'cushions-2' | 'objects-1' | 'objects-2';

export interface DecorRow { name: string; kind: DecorKind; category: string; starter?: true }

export type Difficulty = 'easy' | 'normal' | 'hard' | 'unlimited';

export interface MinigameRow {
  difficulty: Difficulty;
  title: string;
  fiveStarTitle: string;
  /** From 0 to 5 stars. A 0-star time has no threshold, because any slower time gets it. */
  ratings: { stars: number; threshold?: number; rewards: string[] }[];
}

export interface SupremeSourceRow { puff: string; games: string[] }

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

const DECOR_HEADINGS: readonly [string, DecorKind][] = [
  ['Wallpapers', 'wallpaper'], ['Cushions 1', 'cushions-1'], ['Cushions 2', 'cushions-2'], ['Objects 1', 'objects-1'], ['Objects 2', 'objects-2'],
];

export function extractDecor(wikitext: string, where: string): DecorRow[] {
  const starters = new Set([...(/starts with the following Décor items[^\n]*\n((?:\* [^\n]+\n)+)/.exec(wikitext)?.[1] ?? fail(where, 'no starting items'))
    .matchAll(/^\* (.+)$/gm)].map(m => m[1]!.trim()));
  const rows = DECOR_HEADINGS.flatMap(([heading, kind]) => {
    const table = new RegExp(`===${heading}===\\n\\{\\|([\\s\\S]*?)\\n\\|\\}`).exec(wikitext)?.[1] ?? fail(where, `no ${heading} table`);
    return table.split(/\n\|-[^\n]*/).slice(1).map((block): DecorRow => {
      const [, name, category] = /\|\|\s*([^|[\]\n]+?)\s*\|\|\s*([A-Za-z]+)\s*$/.exec(block.trim()) ?? fail(where, `${heading} row ${block.trim().slice(0, 60)}`);
      return { name: name!, kind, category: category!.toLowerCase(), ...(starters.has(name!) ? { starter: true as const } : {}) };
    });
  });
  const unknown = [...starters].filter(name => !rows.some(r => r.name === name));
  if (unknown.length > 0) fail(where, `${unknown.join(', ')} is a starting item in no table`);
  return rows;
}

const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard', 'unlimited'];
const STARS = [0, 1, 2, 3, 4, 4.5, 5];

const cellsOf = (block: string): string[] => block.split(/\|\||\n\|/).map(cell => cell.replace(/^\s*\|?\s*(?:style="[^"]*"(?: rowspan=\d+)?\s*\|)?/, '').replace(/&nbsp;/g, ' ').trim()).filter(Boolean);

/** A count is the first number of its cell. A time is the slowest that earns the rating: the last duration of `51s - 1m` or `&le;15s`. */
function thresholdOf(cell: string, where: string): number | undefined {
  if (cell.startsWith('>')) return undefined;
  const count = /^(?:&ge;)?(\d+)(?:-\d+)? ?(?:Berries|points|puzzles)$/.exec(cell);
  if (count) return Number(count[1]);
  const [, minutes, seconds] = /^(?:&le;|[\dms]+ - )?(?:(\d+)m)?(?:(\d+)s)?$/.exec(cell) ?? fail(where, `threshold ${cell}`);
  return Number(minutes ?? 0) * 60 + Number(seconds ?? 0);
}

export function extractMinigame(wikitext: string, where: string): MinigameRow[] {
  const section = /===Requirements and rewards===([\s\S]*?)===Titles===/.exec(wikitext)?.[1] ?? fail(where, 'no requirements table');
  const thresholds: (number | undefined)[][] = [];
  const rewards: string[][][] = [];
  for (const block of section.split(/\n\|-[^\n]*/)) {
    const cells = cellsOf(block);
    const label = cells.findIndex(cell => /^'''(Berries|Points|Time|Puzzles|Reward)'''$/.test(cell));
    if (label < 0) continue;
    const values = cells.slice(label + 1).filter(cell => cell !== '}');
    if (values.length !== STARS.length) fail(where, `a row of ${cells[label]} has ${values.length} cells`);
    if (cells[label] === "'''Reward'''") rewards.push(values.map(cell => [...cell.matchAll(/Poke Puff (\w+) (\w+) Sprite/g)].map(m => toId(`${m[1]} ${m[2]}`))));
    else thresholds.push(values.map(value => thresholdOf(value, where)));
  }
  const titles = /===Titles===[\s\S]*?(\{\|[\s\S]*?)\n\|\}/.exec(wikitext)?.[1] ?? fail(where, 'no titles table');
  const titleRows = titles.split(/\n\|-[^\n]*/).flatMap(block => {
    const cells = cellsOf(block);
    const label = cells.findIndex(cell => /^'''(Easy|Normal|Hard|Unlimited)'''$/.test(cell));
    return label < 0 ? [] : [cells.slice(label + 1)];
  });
  if (thresholds.length !== 4 || rewards.length !== 4 || titleRows.length !== 4) {
    fail(where, `${thresholds.length} requirement, ${rewards.length} reward and ${titleRows.length} title rows`);
  }
  return DIFFICULTIES.map((difficulty, i) => {
    const [title, fiveStarTitle] = titleRows[i]!;
    if (!title || !fiveStarTitle) fail(where, `no titles for ${difficulty}`);
    return {
      difficulty, title: title!, fiveStarTitle: fiveStarTitle!,
      ratings: STARS.map((stars, n) => {
        if (rewards[i]![n]!.length === 0) fail(where, `no reward for ${stars} stars on ${difficulty}`);
        const threshold = thresholds[i]![n];
        return { stars, ...(threshold === undefined ? {} : { threshold }), rewards: rewards[i]![n]! };
      }),
    };
  });
}

const GAME_OF_SOURCE = /\[\[(?:[^\]|]*\|)?(Berry Picker|Head It|Tile Puzzle)\]\]/;

/** Where each Supreme Poké Puff that a minigame gives comes from. Wish and Honor come from visitors and are not read. */
export function extractSupremeSources(wikitext: string, where: string): SupremeSourceRow[] {
  const rows = [...wikitext.matchAll(/\|\| Supreme (Spring|Summer|Autumn|Winter) \|\| \+\d+ \|\| (From [^\n]+)/g)].map(([, season, source]) => {
    const game = GAME_OF_SOURCE.exec(source!)?.[1];
    if (!game && !/any Unlimited/.test(source!)) fail(where, `source of Supreme ${season}`);
    return { puff: toId(`Supreme ${season}`), games: (game ? [game] : ['Berry Picker', 'Head It', 'Tile Puzzle']).map(toId) };
  });
  if (rows.length !== 4) fail(where, `${rows.length} seasonal Supreme Poké Puffs read`);
  return rows;
}

const minigame = (title: string): BulbapediaPage => ({ title, version: 1, extract: extractMinigame, gameText: true });

export const AMIE_PAGES: Readonly<Record<string, BulbapediaPage>> = {
  'amie-decor': { title: 'List of Pokémon-Amie Décor items', version: 1, extract: extractDecor, gameText: true },
  'amie-berry-picker': minigame('Berry Picker'),
  'amie-head-it': minigame('Head It'),
  'amie-tile-puzzle': minigame('Tile Puzzle'),
  'amie-supreme-puffs': { title: 'Poké Puff', version: 1, extract: extractSupremeSources },
};
