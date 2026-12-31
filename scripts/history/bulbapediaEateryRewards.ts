/**
 * The reward tables of the Battle Café, Battle Buffet and Mauville Food Court pages (decision ticket 039). The buffet's dish names,
 * serving lines and satisfaction lines ship only where `build/eateryRewards.ts` finds them in a second source. Trainers are Trainer records.
 */
import { toId } from '../ids/toId';
import { wikiRows } from './wikiTable';

export interface CafeRewardRow { item: string; towns?: string[] }
export interface BuffetDishRow { name: string; cover: string; multiplier: number; servings: number; everyTurns: number }
export interface BuffetExtract {
  dishes: BuffetDishRow[];
  servings: { count: number; text: string }[];
  rewards: { minScore: number; item: string; text: string; queenText: string }[];
}
export interface FoodCourtRewardRow {
  meal: string;
  item: string;
  count: number;
  turns: number;
  allTrainersBeaten: boolean;
  random: boolean;
  /** `OR`, `AS` or both. */
  games: string[];
}

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

const plain = (cell: string, where: string): string => {
  const text = cell
    .replace(/\{\{bag\|[^{}|]*\}\}/g, '')
    .replace(/\{\{(?:bag2|p)\|([^{}|]*)\}\}/g, '$1')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/''/g, '')
    .replace(/&lt;/g, '<')
    .replace(/\s+/g, ' ')
    .trim();
  if (/[{}[\]]|<\/?[a-z]/i.test(text)) fail(where, `text with markup: ${text.slice(0, 60)}`);
  return text;
};

const tableWith = (wikitext: string, column: string, where: string): string[][] => {
  const table = [...wikitext.matchAll(/^\{\|[\s\S]*?^\|\}/gm)].find(m => new RegExp(`^!.*\\| ${column}\\s*$`, 'm').test(m[0]));
  return table ? wikiRows(table[0]) : fail(where, `no table with a ${column} column`);
};

const itemLists = (section: string): { fields: string[] }[] =>
  [...section.matchAll(/^\{\{Itemlist\|((?:[^{}\n]|\{\{[^{}]*\}\})*)\}\}\s*$/gm)].map(m => ({ fields: m[1]!.split(/\|(?![^[]*\]\])/) }));

export function extractCafeRewards(wikitext: string, where: string): CafeRewardRow[] {
  const section = /^===\s*Rewards\s*===$([\s\S]*?)^==/m.exec(wikitext)?.[1] ?? fail(where, 'no Rewards section');
  return itemLists(section).map(({ fields: [item, note] }) => {
    const m = /\(randomly chosen(?:, (.+?) only)?\)$/.exec(note ?? '') ?? fail(where, `reward note of ${item}`);
    // The ID, because a name such as `Exp. Candy XS` reads as a sentence to the prose check.
    return { item: toId(item!), ...(m[1] ? { towns: m[1].split(' or ') } : {}) };
  });
}

const DEPLETION = /^-(\d) servings? every (second )?turn$/;

export function extractBuffet(wikitext: string, where: string): BuffetExtract {
  const dishes = tableWith(wikitext, 'Dish', where).map(([name, cover, depletion, multiplier]) => {
    const d = DEPLETION.exec(depletion!) ?? fail(where, `depletion ${depletion}`);
    const times = /^×(\d)$/.exec(multiplier!) ?? fail(where, `multiplier ${multiplier}`);
    return { name: plain(name!, where), cover: cover!.toLowerCase(), multiplier: Number(times[1]), servings: Number(d[1]), everyTurns: d[2] ? 2 : 1 };
  });
  const servings = tableWith(wikitext, 'Remainder', where).map(([text, count]) => ({ count: Number(count), text: plain(text!, where) }));
  const rewards = tableWith(wikitext, 'Score', where).map(([score, lines, item]) => {
    const s = /^(?:≥(\d+)|(\d+)-\d+|<\d+)$/.exec(plain(score!, where)) ?? fail(where, `score ${score}`);
    const [text, queen, ...rest] = lines!.split(/<br\s*\/?>/);
    if (!queen || rest.length > 0) fail(where, `satisfaction lines ${lines!.slice(0, 60)}`);
    return { minScore: Number(s[1] ?? s[2] ?? 0), item: plain(item!, where), text: plain(text!, where), queenText: plain(queen!.replace(/^''Buffet queen'':/, ''), where) };
  });
  return { dishes, servings, rewards };
}

export function extractFoodCourtRewards(wikitext: string, where: string): FoodCourtRewardRow[] {
  const items = /^==\s*Items\s*==$([\s\S]*?)^==[^=]/m.exec(wikitext)?.[1] ?? fail(where, 'no Items section');
  return items.split(/^===\s*/m).slice(1).flatMap(section => {
    const meal = plain(section.slice(0, section.indexOf('===')), where);
    return itemLists(section).map(({ fields: [item, note, ...rest] }) => {
      const m = /in exactly (\d+) turns( and defeating all \d+ Trainers)?( \(randomly chosen\))?$/.exec(note ?? '') ?? fail(where, `reward note of ${item}`);
      const times = rest.map(f => /^display=.*×(\d+)$/.exec(f)?.[1]).find(Boolean);
      return {
        meal, item: item!, count: Number(times ?? 1), turns: Number(m[1]), allTrainersBeaten: !!m[2], random: !!m[3],
        games: rest.flatMap(f => /^(OR|AS)=yes$/.exec(f)?.[1] ?? []),
      };
    });
  });
}
