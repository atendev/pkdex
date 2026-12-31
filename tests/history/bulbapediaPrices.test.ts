import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { extractMaterialPrice, MATERIAL_PAGE_TITLES, materialPrices, PRICE_PAGE_TITLES } from '../../scripts/history/bulbapediaPrices';
import { priceFills } from '../../scripts/pipeline/steps';
import { bulbapediaOf } from './bulbapediaOf';

const row = (game: string, buy: string, sell: string) => `{{ItemPrice|{{${game}}}|${buy}|${sell}}}`;
const page = (...rows: string[]) => ['{{ItemPrice/head|items}}', ...rows, '|}'].join('\n');
const LA = 'gameabbrev8|LA';

describe('Legends: Arceus drop material prices (ticket 159)', () => {
  test('reads the Legends: Arceus row, with no buy price for N/A', () => {
    expect(extractMaterialPrice(page(row(LA, '{{PDollar}}1,000', '{{PDollar}}250')), 't')).toEqual({ buy: 1000, sell: 250 });
    expect(extractMaterialPrice(page(row(LA, 'N/A', '{{PDollar}}3,000'), row('gameabbrev9|ZA', 'N/A', '{{PDollar}}750')), 't')).toEqual({ sell: 3000 });
  });

  test('a buy price that rises with the number held is left out', () => {
    const tiers = '{{PDollar}}500{{tt|*|First purchase}}<br>{{PDollar}}600{{tt|*|If the player has one Warding Charm in their satchel}}';
    expect(extractMaterialPrice(page(row(LA, tiers, '{{PDollar}}5')), 't')).toEqual({ sell: 5 });
  });

  test('each added item page takes the item name as its title', () => {
    expect(PRICE_PAGE_TITLES['warding-charm-r']).toBe('Warding Charm');
    expect(PRICE_PAGE_TITLES['snowball-hisui']).toBe('Snowball');
  });

  test('a page without exactly one Legends: Arceus row, or with an unread price, fails', () => {
    expect(() => extractMaterialPrice(page(), 't')).toThrow('0 Legends: Arceus price rows');
    expect(() => extractMaterialPrice(page(row(LA, 'N/A', '{{PDollar}}1'), row(LA, 'N/A', '{{PDollar}}2')), 't')).toThrow('2 Legends: Arceus price rows');
    expect(() => extractMaterialPrice(page(row(LA, '{{PDollar}}40', 'N/A')), 't')).toThrow('a price is "N/A"');
  });

  test('a shop price that is not 4 times the sell price fails', () => {
    const extracts = Object.fromEntries(Object.keys(PRICE_PAGE_TITLES).map(id => [`price-${id}`, { sell: 10 }]));
    const data = (wood: object) => bulbapediaOf({ ...extracts, 'price-wood': wood });
    expect(materialPrices(data({ buy: 40, sell: 10 }))['legends-arceus']!.wood).toEqual({ buy: 40, sell: 10 });
    expect(() => materialPrices(data({ buy: 50, sell: 10 }))).toThrow('wood: buy 50 is not 4 times sell 10');
  });

  test('a page that gives only a sell price keeps the buy price of a shop', () => {
    expect(priceFills({ 'legends-arceus': { remedy: { buy: 300 } } }, { 'legends-arceus': { remedy: { sell: 75 } } })).toEqual({ 'legends-arceus': { remedy: { buy: 300, sell: 75 } } });
  });

  test('there is a page for every drop material', () => {
    const table = JSON.parse(readFileSync(new URL('../../tables/drop-materials.json', import.meta.url), 'utf8')) as { entries: { id: string }[] };
    expect(Object.keys(MATERIAL_PAGE_TITLES)).toEqual(table.entries.map(e => e.id));
  });
});
