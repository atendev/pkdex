import { toId } from '../ids/toId';
import type { Bulbapedia } from './bulbapedia';
import type { BerryPageExtract } from './bulbapediaBerryPages';
import type { BulbapediaPage } from './bulbapediaSource';

/** The version group the material pages are read for. */
const GROUP = 'legends-arceus';
export const PRICE_PAGE_PREFIX = 'price-';

/** The page of each Legends: Arceus drop material of `tables/drop-materials.json`, by item id (ticket 140). "Apricorn" alone is the page of the older coloured fruits. */
export const MATERIAL_PAGE_TITLES: Readonly<Record<string, string>> = {
  apricorn: 'Apricorn (item)',
  'ball-of-mud': 'Ball of Mud',
  'black-tumblestone': 'Black Tumblestone',
  bugwort: 'Bugwort',
  'caster-fern': 'Caster Fern',
  'crunchy-salt': 'Crunchy Salt',
  'dazzling-honey': 'Dazzling Honey',
  'grit-dust': 'Grit Dust',
  'grit-gravel': 'Grit Gravel',
  'grit-pebble': 'Grit Pebble',
  'grit-rock': 'Grit Rock',
  'hearty-grains': 'Hearty Grains',
  'iron-chunk': 'Iron Chunk',
  'kings-leaf': "King's Leaf",
  'medicinal-leek': 'Medicinal Leek',
  'pep-up-plant': 'Pep-Up Plant',
  'plump-beans': 'Plump Beans',
  'pop-pod': 'Pop Pod',
  'seed-of-mastery': 'Seed of Mastery',
  'sky-tumblestone': 'Sky Tumblestone',
  'sootfoot-root': 'Sootfoot Root',
  'spoiled-apricorn': 'Spoiled Apricorn',
  'springy-mushroom': 'Springy Mushroom',
  tumblestone: 'Tumblestone',
  vivichoke: 'Vivichoke',
  wood: 'Wood',
};

/** A shop price in Pokédollars. `buy` is absent where the item is not sold. */
export interface MaterialPrice {
  buy?: number;
  sell: number;
}

/** The one Legends: Arceus row of a page's price table. Another game's row, and prose about other offers for the item, are not read. */
export function extractMaterialPrice(wikitext: string, where: string): MaterialPrice {
  const fail = (why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };
  const rows = [...wikitext.matchAll(/^\{\{ItemPrice\|\{\{gameabbrev8\|LA\}\}\|(.*)\}\}$/gm)];
  if (rows.length !== 1) fail(`${rows.length} Legends: Arceus price rows`);
  const cells = rows[0]![1]!.split('|');
  if (cells.length !== 2) fail(`the price row has ${cells.length} cells, not 2`);
  const price = (cell: string): number => {
    const m = /^\{\{PDollar\}\}(\d{1,3}(?:,\d{3})*)$/.exec(cell);
    return m ? Number(m[1]!.replaceAll(',', '')) : fail(`a price is ${JSON.stringify(cell)}`);
  };
  const [buy, sell] = cells as [string, string];
  return { ...(buy === 'N/A' ? {} : { buy: price(buy) }), sell: price(sell) };
}

export const MATERIAL_PRICE_PAGES: Readonly<Record<string, BulbapediaPage>> = Object.fromEntries(
  Object.entries(MATERIAL_PAGE_TITLES).map(([id, title]) => [`${PRICE_PAGE_PREFIX}${id}`, { title, version: 1, extract: extractMaterialPrice }]),
);

/**
 * The material prices by version group and item id. No higher tier holds them, so the one check is that a shop price is 4 times the sell price,
 * as it is in all 18 rows that have both. It never fills a missing price.
 */
export function materialPrices(bulbapedia: Bulbapedia): Record<string, Record<string, MaterialPrice>> {
  const prices = Object.keys(MATERIAL_PAGE_TITLES).map(id => {
    const price = bulbapedia.materialPrice(id);
    if (price.buy !== undefined && price.buy !== price.sell * 4) throw new Error(`Bulbapedia ${id}: buy ${price.buy} is not 4 times sell ${price.sell}`);
    return [id, price] as const;
  });
  return { [GROUP]: Object.fromEntries(prices) };
}

/** The sell price of each Hyper Berry whose page gives one. */
export function hyperBerryPrices(pages: readonly BerryPageExtract[]): Record<string, Record<string, MaterialPrice>> {
  const prices = pages.flatMap(p => (p.title.startsWith('Hyper ') && p.zaSellPrice !== undefined ? [[toId(p.title), { sell: p.zaSellPrice }] as const] : []));
  return { 'mega-dimension': Object.fromEntries(prices) };
}
