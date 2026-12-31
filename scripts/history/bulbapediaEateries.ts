/**
 * The tables of the restaurant, café and stall food pages (ticket 037). Dish descriptions are the games' own text; `build/eateries.ts` ships
 * them only where a second source has the same words. Where a branch stands and the pages' own writing are not taken.
 */
import type { BulbapediaPage, BulbapediaRevision } from './bulbapediaSource';
import { extractBuffet, extractCafeRewards, extractFoodCourtRewards } from './bulbapediaEateryRewards';
import { sectionTables, wikiRows } from './wikiTable';

export interface MealPowerRow { power: string; type?: string; level?: number }
export interface PaldeaDishRow { name: string; price: number; currency: 'pokedollar' | 'blueberry-point'; mealPowers: MealPowerRow[]; text: string; towns?: string[] }
export interface PaldeaEateryRow {
  title: string;
  /** Rows of the page's location table per town. Empty when the page has no table. */
  branches: { town: string; count: number }[];
  dishes: PaldeaDishRow[];
}
export interface CafeMenuRow { menu: 'coffee' | 'tea' | 'other'; name: string; price: number }
export interface CafeRow { title: string; rows: CafeMenuRow[] }
export interface JuiceBerryRow { name: string; color: string; group: number }
export interface AlolaCafeExtract {
  cafes: { location: string; drinks: string[] }[];
  beanRewards: { beansFed: number; item: string }[];
  dailyBonus: { day: string; item: string }[];
}
export interface CafeItemRow { item: string; soldAtCafeInAlola: boolean }

type Page = BulbapediaRevision & { title: string };

const fail = (where: string, why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };

/** The wiki markup of one cell as the words it shows. */
const shown = (cell: string): string => cell
  .replace(/\[\[File:[^\]]*\]\]/g, '')
  .replace(/\{\{typecolor\|([^{}|]*)\}\}/g, '$1')
  .replace(/\{\{rt\|(\d+)\|Alola\}\}/g, 'Alola Route $1')
  .replace(/\{\{color\|[^{}|]*\|([^{}|]*)\}\}/g, '$1')
  .replace(/\{\{(?:bag2|i|p|b)\|([^{}|]*)\}\}/g, '$1')
  .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
  .trim();

function plainText(cell: string, where: string): string {
  const text = shown(cell).replace(/<br\s*\/?>/g, ' ').replace(/\s+/g, ' ').trim();
  if (/[{}[\]]|<\/?[a-z]/i.test(text)) fail(where, `text with markup: ${text.slice(0, 60)}`);
  return text;
}

const amount = (cell: string, where: string): number => {
  const n = Number(cell.replace(/,/g, ''));
  return Number.isInteger(n) && n > 0 ? n : fail(where, `not an amount: ${cell}`);
};

const rowsUnder = (wikitext: string, heading: string, where: string): string[][] => {
  const table = sectionTables(wikitext, heading)[0];
  return table ? wikiRows(table) : fail(where, `no table under ${heading}`);
};

function mealPower(line: string, where: string): MealPowerRow {
  const m = /^(.+? Power):?(?: (All Types|[A-Za-z]+))?(?: \((\d)\))?$/.exec(line) ?? fail(where, `meal power ${line}`);
  return { power: m[1]!, ...(m[2] ? { type: m[2] === 'All Types' ? 'all' : m[2] } : {}), ...(m[3] ? { level: Number(m[3]) } : {}) };
}

function price(cell: string, where: string): Pick<PaldeaDishRow, 'price' | 'currency'> {
  const dollars = /^\{\{PDollar\}\}([\d,]+)$/i.exec(cell);
  if (dollars) return { price: amount(dollars[1]!, where), currency: 'pokedollar' };
  const points = /^([\d,]+) \[\[Blueberry Point\|BP\]\]$/.exec(cell) ?? fail(where, `price ${cell}`);
  return { price: amount(points[1]!, where), currency: 'blueberry-point' };
}

function dishesOf(wikitext: string, where: string): PaldeaDishRow[] {
  return [...wikitext.matchAll(/^\{\|[\s\S]*?^\|\}/gm)].filter(table => table[0].includes('Meal Power')).flatMap(table => {
    // A level-four heading over a menu names the towns that sell it.
    const heading = [...wikitext.slice(0, table.index).matchAll(/^(=+)\s*(.*?)\s*\1\s*$/gm)].at(-1);
    const towns = heading?.[1] === '====' ? heading[2]!.split(/,\s*|\s+and\s+/).map(shown) : undefined;
    return wikiRows(table[0]).map(row => {
      const [name, cost, , powers, text] = row.length === 5 ? row : fail(where, `dish row ${row.join(' | ').slice(0, 80)}`);
      const dish = plainText(name!.split(/<br/)[0]!, where);
      const at = `${where} ${dish}`;
      return {
        name: dish, ...price(cost!.trim(), at),
        mealPowers: powers!.split(/<br\s*\/?>/).map(line => shown(line)).filter(Boolean).map(line => mealPower(line, at)),
        text: plainText(text!, at), ...(towns ? { towns } : {}),
      };
    });
  });
}

function branchesOf(wikitext: string, where: string): { town: string; count: number }[] {
  const table = [...sectionTables(wikitext, 'Locations'), ...sectionTables(wikitext, 'Location')][0];
  if (!table) return [];
  const counts = new Map<string, number>();
  for (const [town, detail] of wikiRows(table)) {
    const name = plainText(town!, where);
    const times = /\(×(\d+)\)/.exec(detail ?? '')?.[1];
    counts.set(name, (counts.get(name) ?? 0) + Number(times ?? 1));
  }
  return [...counts].map(([town, count]) => ({ town, count }));
}

export function extractPaldeaEateries(pages: readonly Page[]): PaldeaEateryRow[] {
  return pages.map(({ title, wikitext }) => {
    const dishes = dishesOf(wikitext, title);
    if (dishes.length === 0) fail(title, 'no dishes read');
    return { title, branches: branchesOf(wikitext, title), dishes };
  });
}

const MENUS = [['coffee', 'Coffee menu'], ['tea', 'Tea menu'], ['other', 'Something else']] as const;

export function extractCafeMenus(pages: readonly Page[]): CafeRow[] {
  return pages.map(({ title, wikitext }) => {
    const rows = MENUS.flatMap(([menu, heading]) => sectionTables(wikitext, heading).flatMap(table => wikiRows(table).map(([name, cost]) => ({
      menu, name: plainText(name!, title), price: amount(/^\{\{pdollar\}\}([\d,]+)$/i.exec(cost!.trim())?.[1] ?? fail(title, `price ${cost}`), title),
    }))));
    if (rows.length === 0) fail(title, 'no menu read');
    return { title, rows };
  });
}

const COLOR_GROUPS = 3;

export function extractJuiceBerries(wikitext: string, where: string): JuiceBerryRow[] {
  return rowsUnder(wikitext, 'Berry groups', where).flatMap(row => {
    const color = plainText(row[0]!, where).toLowerCase();
    if (row.length !== COLOR_GROUPS + 1) fail(where, `the ${color} row has ${row.length} cells`);
    return row.slice(1).flatMap((cell, i) => [...cell.matchAll(/\{\{Bag3\|(?:[^{}|]*\|)?([^{}|]+)\}\}/g)].map(m => ({ name: m[1]!, color, group: i + 1 })));
  });
}

export function extractAlolaCafes(wikitext: string, where: string): AlolaCafeExtract {
  const cafes = rowsUnder(wikitext, 'Drink availability', where).flatMap(([places, drinks]) =>
    shown(places!).split(', ').map(location => ({ location: plainText(location, where), drinks: plainText(drinks!, where).split(', ') })));
  const beanRewards = rowsUnder(wikitext, 'Poké Bean feeding rewards', where).map(([beans, item]) => ({ beansFed: amount(beans!.trim(), where), item: plainText(item!, where) }));
  const dailyBonus = rowsUnder(wikitext, 'Bonus with drink', where).map(([day, item]) => ({ day: plainText(day!, where), item: plainText(item!, where) }));
  return { cafes, beanRewards, dailyBonus };
}

/** Whether an item's page lists the Pokémon Center Café among its Sun, Moon, Ultra Sun and Ultra Moon sources. */
export function extractCafeItems(pages: readonly Page[]): CafeItemRow[] {
  return pages.map(({ title, wikitext }) => ({
    item: title,
    soldAtCafeInAlola: wikitext.split(/\n\|-/).some(row => row.includes('{{gameabbrev7|SMUSUM}}') && row.includes('[[Pokémon Center Café]]')),
  }));
}

export const PALDEA_EATERY_TITLES = [
  'Sushi High Roller (Paldea)', 'Sugar-N-Ice', 'Candy Fruit Stand', 'Treasure Eatery', 'Every Wich Way', 'Seafood Fresco', 'Seabreeze Café', 'Go-For-Broke Grill', "Barato's",
  'Gastronomie en Famille', 'Jade Palace Garden', 'Kofu Lounge', 'Shaved Ice Stand', 'Blueberry Academy Cafeteria', 'Kanto Crepes', 'Smoochurro', 'Chic Kebab', 'Ice Cream Stand', 'Kitakami Hall',
];
export const ZA_CAFE_TITLES = [
  'Café Bataille', 'Café Woof', 'Café Soleil', 'Café Cyclone', 'Café Introversion', 'Café Kizuna', 'Café Action!', 'Café Classe', 'Café Pokémon-Amie', 'Shutterbug Café',
  'Nouveau Café', 'Nouveau Café (Truck No. 2)', 'Nouveau Café (Truck No. 3)', 'Café Rouleau', 'Café Gallant', 'Café Triste', 'Café Ultimo',
];
const CAFE_ITEM_TITLES = ['Sweet Heart', 'Lumiose Galette', 'Rage Candy Bar', 'Casteliacone', 'Old Gateau', 'Shalour Sable', 'Lava Cookie', 'Rare Candy'];

const many = (titles: readonly string[], extractMembers: (pages: readonly Page[]) => unknown, gameText?: true): BulbapediaPage =>
  ({ title: titles[0]!, titles, version: 1, extract: () => [], extractMembers, ...(gameText ? { gameText } : {}) });

export const EATERY_PAGES: Readonly<Record<string, BulbapediaPage>> = {
  'paldea-eateries': many(PALDEA_EATERY_TITLES, extractPaldeaEateries, true),
  // Game text too: names such as `Action! Blend` read as sentences.
  'za-cafes': many(ZA_CAFE_TITLES, extractCafeMenus, true),
  'juice-berries': { title: 'Juice Shoppe', version: 1, extract: extractJuiceBerries },
  'alola-cafes': { title: 'Pokémon Center Café', version: 1, extract: extractAlolaCafes },
  'alola-cafe-items': many(CAFE_ITEM_TITLES, extractCafeItems),
  'battle-cafe': { title: 'Battle Café', version: 1, extract: extractCafeRewards },
  // Game text: the dish names and the lines the game shows.
  'battle-buffet': { title: 'Battle Buffet', version: 1, extract: extractBuffet, gameText: true },
  'mauville-food-court': { title: 'Mauville Food Court', version: 1, extract: extractFoodCourtRewards },
};
