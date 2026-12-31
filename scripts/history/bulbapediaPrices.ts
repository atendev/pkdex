import added from '../../tables/added-items.json';
import { toId } from '../ids/toId';
import type { Bulbapedia } from './bulbapedia';
import type { BerryPageExtract } from './bulbapediaBerryPages';
import type { BulbapediaPage } from './bulbapediaSource';
import { templates } from './bulbapediaText';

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

/** The Legends: Arceus items of `tables/added-items.json` whose page gives a price, by item id. Each page's title is the item's name. */
const ADDED_ITEM_IDS = [
  'jubilife-muffin', 'remedy', 'fine-remedy', 'superb-remedy', 'aux-power', 'aux-guard',
  'aux-evasion', 'aux-powerguard', 'choice-dumpling', 'twice-spiced-radish', 'swap-snack', 'sticky-glob',
  'scatter-bang', 'smoke-bomb', 'stealth-spray', 'pokeshi-doll', 'snowball-hisui', 'cake-lure-base',
  'honey-cake', 'grain-cake', 'bean-cake', 'mushroom-cake', 'salt-cake', 'swordcap',
  'iron-barktongue', 'doppel-bonnets', 'direshroom', 'sand-radish', 'candy-truffle', 'tempting-charm-b',
  'tempting-charm-p', 'tempting-charm-r', 'tempting-charm-t', 'tempting-charm-y', 'survival-charm-b', 'survival-charm-p',
  'survival-charm-r', 'survival-charm-t', 'survival-charm-y', 'warding-charm-b', 'warding-charm-p', 'warding-charm-r',
  'warding-charm-t', 'warding-charm-y',
];

/** Every page read for a Legends: Arceus price, by item id. */
export const PRICE_PAGE_TITLES: Readonly<Record<string, string>> = {
  ...MATERIAL_PAGE_TITLES,
  ...Object.fromEntries(ADDED_ITEM_IDS.map(id => [id, added.entries.find(e => e.id === id)!.name])),
};

/** A shop price in Pokédollars. `buy` is absent where the item is not sold. */
export interface MaterialPrice {
  buy?: number;
  sell: number;
}

/**
 * The one Legends: Arceus row of a page's price table. Another game's row, and prose about other offers for the item, are not read.
 * A charm's buy price rises with the number held, which one value cannot say, so only its sell price is read.
 */
export function extractMaterialPrice(wikitext: string, where: string): MaterialPrice {
  const fail = (why: string): never => { throw new Error(`Bulbapedia ${where}: ${why}`); };
  const rows = templates(wikitext, /^\{\{ItemPrice\|/gm).filter(([game]) => game === '{{gameabbrev8|LA}}');
  if (rows.length !== 1) fail(`${rows.length} Legends: Arceus price rows`);
  const cells = rows[0]!.slice(1);
  if (cells.length !== 2) fail(`the price row has ${cells.length} cells, not 2`);
  const price = (cell: string): number => {
    const m = /^\{\{PDollar\}\}(\d{1,3}(?:,\d{3})*)$/.exec(cell);
    return m ? Number(m[1]!.replaceAll(',', '')) : fail(`a price is ${JSON.stringify(cell)}`);
  };
  const [buy, sell] = cells as [string, string];
  const tiered = buy.includes('{{tt|*|First purchase}}');
  return { ...(buy === 'N/A' || tiered ? {} : { buy: price(buy) }), sell: price(sell) };
}

export const MATERIAL_PRICE_PAGES: Readonly<Record<string, BulbapediaPage>> = Object.fromEntries(
  Object.entries(PRICE_PAGE_TITLES).map(([id, title]) => [`${PRICE_PAGE_PREFIX}${id}`, { title, version: 1, extract: extractMaterialPrice }]),
);

/**
 * The Legends: Arceus page prices by version group and item id. No higher tier holds them, so the one check is that a shop price is 4 times the sell price,
 * as it is in every row that has both. It never fills a missing price.
 */
export function materialPrices(bulbapedia: Bulbapedia): Record<string, Record<string, MaterialPrice>> {
  const prices = Object.keys(PRICE_PAGE_TITLES).map(id => {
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
