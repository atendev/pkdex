import { describe, expect, test } from 'bun:test';
import { ownGranularity } from '../../scripts/history/granularity';
import { settlePrices, type BuySource } from '../../scripts/history/settlePrices';
import type { RawItemPrice } from '../../scripts/pipeline/rawTypes';

const items = { 'ultra-ball': { sourceIds: { pokeapi: 'ultra-ball' } } };
const price = (group: string, buy: number | null, sell: number | null): RawItemPrice =>
  ({ item: { name: 'ultra-ball' }, versiongroup: { name: group }, purchase_price: buy, sell_price: sell });
const table = (buy: number | null, fillOnly = false): BuySource => ({ name: 'almars', groups: ['xd'], fillOnly, buy: () => buy });
const settle = (rows: RawItemPrice[], sources: BuySource[] = [], fills = {}) =>
  settlePrices({ items, rows, sources, fills }, ['xd']);
const settled = (...args: Parameters<typeof settle>) => settle(...args).values['ultra-ball']?.xd?.price;

describe('settlePrices', () => {
  test('a PokeAPI row is the group\'s own', () => {
    expect(settled([price('xd', 1200, 600)])).toEqual({ value: { buy: 1200, sell: 600 }, source: 'pokeapi', own: true });
    expect(ownGranularity({ item: settle([price('xd', 1200, 600)]).values }).of('item.price', 'xd')).toBe('version-group');
  });

  test('a table wins on buy, PokeAPI keeps sell, and the two buy prices are compared', () => {
    expect(settled([price('xd', 1200, 600)], [table(1000)])).toEqual({ value: { buy: 1000, sell: 600 }, source: 'almars' });
    expect(settle([price('xd', 1200, 600)], [table(1000)]).comparisons).toEqual([
      { kind: 'item', id: 'ultra-ball', fieldPath: 'price.buy', versionGroup: 'xd', a: { source: 'pokeapi', value: 1200 }, b: { source: 'almars', value: 1000 } },
    ]);
  });

  test('a fill-only table never replaces a PokeAPI buy price', () => {
    expect(settled([price('xd', 1200, 600)], [table(1000, true)])).toMatchObject({ value: { buy: 1200, sell: 600 }, source: 'pokeapi' });
    expect(settled([price('xd', null, 600)], [table(1000, true)])).toEqual({ value: { buy: 1000, sell: 600 }, source: 'almars' });
    expect(settle([price('xd', null, 600)], [table(1000, true)]).comparisons).toEqual([]);
  });

  test('a fill applies only where no row or table prices the item, and is the group\'s own', () => {
    const fills = { xd: { 'ultra-ball': { buy: 40, sell: 10 } } };
    expect(settled([], [table(null)], fills)).toEqual({ value: { buy: 40, sell: 10 }, source: 'bulbapedia' });
    expect(settled([price('xd', 1200, 600)], [], fills)).toMatchObject({ source: 'pokeapi' });
  });

  test('a fill gives the buy price a PokeAPI row lacks', () => {
    expect(settled([price('xd', null, 600)], [], { xd: { 'ultra-ball': { buy: 1200 } } })).toEqual({ value: { buy: 1200, sell: 600 }, source: 'bulbapedia' });
  });

  test('an item nothing prices has no entry', () => {
    expect(settle([price('xd', 1200, null)], [table(null)]).values).toEqual({});
  });
});

describe('a DLC group', () => {
  const dlc = (rows: RawItemPrice[], fills = {}) => settlePrices({ items, rows, sources: [], fills }, ['sword-shield', 'the-isle-of-armor']).values['ultra-ball']!['the-isle-of-armor']?.price;

  test('takes its base game\'s price, and a price of its own shop first', () => {
    const base = [price('sword-shield', 800, 400)];
    expect(dlc(base)).toMatchObject({ value: { buy: 800, sell: 400 } });
    expect(dlc(base, { 'the-isle-of-armor': { 'ultra-ball': { buy: 700 } } })).toMatchObject({ value: { buy: 700 } });
  });
});
