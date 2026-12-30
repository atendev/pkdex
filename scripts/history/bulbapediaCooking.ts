import type { BulbapediaPage } from './bulbapediaSource';
import { sectionTables, wikiRows } from './wikiTable';

export interface SandwichRecipeRow { number: number; name: string; ingredients: string[]; mealPowers: { power: string; type?: string; level: number }[]; text: string }
export interface SandwichIngredientRow { name: string; flavors: Record<string, number>; powers: Record<string, number>; types: Record<string, number> }
export interface CurryRow { number: number; name: string; keyIngredient?: string; text: string }
export interface DonutPowerRow { power: string; level: number; type?: string; flavor: string; text: string; adjective: string }

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** The wiki markup of one cell as the words it shows. A template or tag it does not know stays, and `plainText` fails on it. */
const shown = (cell: string): string => cell
  .replace(/\[\[File:[^\]]*\]\]/g, '')
  .replace(/\{\{sic\}\}/g, '')
  .replace(/\{\{(?:i|p|t|m|b)\|([^{}|]*)\}\}/g, '$1')
  .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
  .trim();

function plainText(cell: string, where: string): string {
  const text = shown(cell).replace(/<br\s*\/?>/g, ' ').replace(/\s+/g, ' ');
  if (/[{}[\]]|<\/?[a-z]/i.test(text)) fail(where, `text with markup: ${text.slice(0, 60)}`);
  return text;
}

const listed = (cell: string): string[] => cell.split(/\n|<br\s*\/?>/).map(line => shown(line.replace(/^\*+/, ''))).filter(Boolean);

function tableOf(wikitext: string, heading: string, where: string): string[][] {
  const table = sectionTables(wikitext, heading)[0];
  if (!table) return fail(where, `no table under ${heading}`);
  return wikiRows(table);
}

export function extractSandwichRecipes(wikitext: string, where: string): SandwichRecipeRow[] {
  return tableOf(wikitext, 'Recipes', where).map(([number, name, , ingredients, powers, text]) => ({
    number: Number(number),
    name: plainText(name!, where),
    ingredients: listed(ingredients!),
    mealPowers: listed(powers!).map(line => {
      const m = /^(.+? Power):?(?: ([A-Za-z]+))? Lv\. ?(\d)\.?$/.exec(line) ?? fail(where, `${name} has the meal power ${line}`);
      return { power: m[1]!, ...(m[2] ? { type: m[2] } : {}), level: Number(m[3]) };
    }),
    text: plainText(text!, `${where} ${name}`),
  }));
}

/** `Salty: 8<br>Sour: 20`. */
const values = (cell: string, where: string): Record<string, number> => Object.fromEntries(listed(cell === 'N/A' ? '' : cell).map(line => {
  const m = /^([A-Za-z. ]+): ([-−]?\d+)$/.exec(line) ?? fail(where, `value line ${line}`);
  return [m[1]!, Number(m[2]!.replace('−', '-'))];
}));

export function extractSandwichIngredients(wikitext: string, where: string): SandwichIngredientRow[] {
  const at = wikitext.indexOf('==Pokémon Scarlet and Violet==');
  const section = wikitext.slice(at);
  return ['Condiments', 'Ingredients', 'Other'].flatMap(heading => tableOf(section, heading, where)).map(row => {
    const [item, , , flavors, powers, types] = row;
    const here = `${where} ${item}`;
    return { name: shown(item!), flavors: values(flavors!, here), powers: values(powers!, here), types: values(types!, here) };
  });
}

export interface PortionRow { name: string; galarian: boolean }
export interface CurryExtract { curries: CurryRow[]; portions: { small: PortionRow[]; large: PortionRow[] } }

/** `{{Pokeli|222G|Corsola|...}}` rows under a curry size heading. */
function portionRows(wikitext: string, heading: string, where: string): PortionRow[] {
  const section = wikitext.split(`====${heading}====`)[1]?.split(/\n==/)[0] ?? fail(where, `no ${heading}`);
  const rows = [...section.matchAll(/\{\{Pokeli\|(\d+)(G?)\|([^|}]+)/g)].map(m => ({ name: m[3]!, galarian: m[2] === 'G' }));
  return rows.length > 0 ? rows : fail(where, `no Pokémon under ${heading}`);
}

/** The Curry Dex (kind, key ingredient and description of each of the 151 curries) and the Pokémon with a small or large portion. */
export function extractCurries(wikitext: string, where: string): CurryExtract {
  const curries = tableOf(wikitext, 'Curry types', where).map(row => {
    const number = Number(row[0]);
    const name = plainText(row[1]!, where);
    const ingredient = listed(row.at(-2)!).at(-1)!;
    return { number, name, ...(ingredient === 'None' ? {} : { keyIngredient: ingredient }), text: plainText(row.at(-1)!, `${where} ${name}`) };
  });
  return { curries, portions: { small: portionRows(wikitext, 'Small Curry', where), large: portionRows(wikitext, 'Large Curry', where) } };
}

export function extractDonutPowers(wikitext: string, where: string): DonutPowerRow[] {
  return tableOf(wikitext, 'List of Flavor Powers', where).map(([label, flavor, text, adjective]) => {
    const m = /^([^:(]+?)(?:: ([\p{L} ]+))?(?: \(Lv\. (\d)\))?$/u.exec(shown(label!)) ?? fail(where, `flavor power ${label}`);
    return { power: m[1]!, level: Number(m[3] ?? 1), ...(m[2] ? { type: m[2] } : {}), flavor: shown(flavor!).replace('—', ''), text: plainText(text!, `${where} ${label}`), adjective: shown(adjective!).replace('—', '') };
  });
}

export interface PokeblockNpcRow {
  berry: string;
  /** The Pokéblock with one, two and three NPCs, then with the Blend Master, which e-Reader Berries have no cell for. */
  blocks: { color: string; level: number }[];
}

export function extractPokeblockNpcResults(wikitext: string, where: string): PokeblockNpcRow[] {
  const table = sectionTables(wikitext, 'Blending with non-playable characters').find(t => t.includes('Lvl at 100')) ?? fail(where, 'no NPC results table');
  return wikiRows(table).map(row => {
    const berry = shown(row[2] ?? '');
    const blocks = [];
    // e-Reader Berries have `N/A` for the Blend Master, who is only in Emerald.
    for (let at = 3; at + 1 < row.length && !row[at]!.startsWith('N/A'); at += 2) {
      // `Gold/Purple{{tt|*|...}}` is gold at the speed of the level column and purple below it.
      const color = /^[A-Za-z]+/.exec(row[at]!)?.[0] ?? fail(where, `${berry} has the color ${row[at]}`);
      blocks.push({ color: color.toLowerCase(), level: Number.parseInt(row[at + 1]!, 10) });
    }
    if (!berry || blocks.length < 3 || blocks.some(b => !Number.isInteger(b.level))) fail(where, `row ${row.join(' | ').slice(0, 80)}`);
    return { berry, blocks };
  });
}

export const COOKING_PAGES: Readonly<Record<string, BulbapediaPage>> = {
  'sandwich-recipes': { title: 'Sandwich recipe', version: 1, gameText: true, extract: extractSandwichRecipes },
  'sandwich-ingredients': { title: 'Ingredient', version: 1, extract: extractSandwichIngredients },
  'curry-dex': { title: 'Curry', version: 2, gameText: true, extract: extractCurries },
  'donut-powers': { title: 'Donut', version: 1, gameText: true, extract: extractDonutPowers },
  'pokeblock-npc': { title: 'Pokéblock', version: 1, extract: extractPokeblockNpcResults },
};
