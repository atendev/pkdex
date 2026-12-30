import { describe, expect, test } from 'bun:test';
import { buildAbilityHistory } from '../../scripts/history/abilityOverlays';
import { buildItemHistory } from '../../scripts/history/itemOverlays';
import { settlePrices, type BuySource } from '../../scripts/history/settlePrices';
import { marker } from '../../scripts/history/markers';
import { ExceptionSet } from '../../scripts/pipeline/exceptions';
import type { RawItemPrice } from '../../scripts/pipeline/rawTypes';
import { TextRedactions } from '../../scripts/pipeline/redactions';
import type { Item } from '../../scripts/schema/item';
import type { Ability } from '../../scripts/schema/moves';

const redactionsOf = (...keys: string[]) =>
  new TextRedactions(new ExceptionSet('text-redactions', keys.map(key => ({ key, reason: 'test', added: '2026-12-06' }))));

const groups = {
  'red-blue': { generation: 1 },
  'ruby-sapphire': { generation: 3 },
  'diamond-pearl': { generation: 4 },
  'x-y': { generation: 6 },
  'legends-arceus': { generation: 8 },
  'scarlet-violet': { generation: 9 },
};
const moves = { fling: { introducedIn: 4 }, 'natural-gift': { introducedIn: 4 } };
const presence = {
  'diamond-pearl': { moves: { present: ['fling', 'natural-gift'] } },
  'x-y': { moves: { present: ['fling', 'natural-gift'] } },
  'legends-arceus': { moves: { present: [] } },
  'scarlet-violet': { moves: { present: ['fling'] } },
};

const item = (id: string, extra: Partial<Item> = {}) => ({
  id, name: id, sourceIds: { showdown: id.replaceAll('-', ''), pokeapi: id }, introducedIn: 1,
  effect: 'now', shortEffect: 'now', naturalGift: marker('did-not-exist'), ...extra,
}) as unknown as Item;

const price = (name: string, group: string, buy: number | null, sell: number | null): RawItemPrice =>
  ({ item: { name }, versiongroup: { name: group }, purchase_price: buy, sell_price: sell });

const pricesOf = (record: Item, rows: RawItemPrice[], sources: BuySource[] = []) =>
  settlePrices({ items: { [record.id]: record }, rows, sources, fills: {} }, Object.keys(groups)).values;

const build = (record: Item, rows: RawItemPrice[] = [], redactions = redactionsOf()) =>
  buildItemHistory({ [record.id]: record }, groups, presence, moves, pricesOf(record, rows), redactions)[record.id]!;

describe('item history (spec Appendix A rows 55 and 96)', () => {
  const sitrus = build(item('sitrus-berry', { introducedIn: 3, fling: { power: 10 } }));

  test('a group without the Fling or Natural Gift move says so, from presence', () => {
    expect(sitrus.history!['ruby-sapphire']!.fling).toEqual(marker('did-not-exist'));
    expect(sitrus.history!['ruby-sapphire']).not.toHaveProperty('naturalGift');
    expect(sitrus.history!['scarlet-violet']).not.toHaveProperty('naturalGift');
  });

  test('a group with Natural Gift holds its value there', () => {
    expect(sitrus.history!['diamond-pearl']!.naturalGift).toEqual({ power: 60, type: 'psychic' });
    expect(sitrus.history!['x-y']!.naturalGift).toEqual({ power: 80, type: 'psychic' });
  });

  test('a group with the move and no data for the item holds none-in-this-game', () => {
    const leftovers = build(item('leftovers', { introducedIn: 2 }));
    expect(leftovers.history!['diamond-pearl']!.naturalGift).toEqual(marker('none-in-this-game'));
  });

  test('a Generation 9 item @pkmn only holds as Future keeps the snapshot Fling', () => {
    const stone = build(item('glimmoranite', { introducedIn: 9, fling: { power: 80 } }));
    expect(stone.history?.['scarlet-violet'] ?? {}).not.toHaveProperty('fling');
  });

  test('a move the roster does not know about leaves its field alone', () => {
    const unknown = { 'diamond-pearl': { moves: { present: [], unknown: ['fling', 'natural-gift'] } } };
    const record = item('sitrus-berry', { introducedIn: 3, fling: { power: 10 } });
    const built = buildItemHistory({ [record.id]: record }, groups, unknown, moves, {}, redactionsOf())[record.id]!;
    expect(built.history!['diamond-pearl']).not.toHaveProperty('fling');
    expect(built.history!['diamond-pearl']).not.toHaveProperty('naturalGift');
  });

  test('a group before the item has no overlay', () => {
    expect(sitrus.history).not.toHaveProperty('red-blue');
  });

  test('a generation @pkmn has no entry for holds no-source text', () => {
    const crystal = build(item('adamant-crystal', { introducedIn: 8 }));
    expect(crystal.history!['legends-arceus']).toMatchObject({ effect: marker('no-source'), shortEffect: marker('no-source') });
  });

  test('a redacted field leaves every overlay with no marker', () => {
    const redacted = build(item('sitrus-berry', { introducedIn: 3, effect: undefined }), [], redactionsOf('item:sitrus-berry:effect'));
    expect(Object.values(redacted.history!).filter(o => 'effect' in o)).toEqual([]);
  });

  test('price: the snapshot takes scarlet-violet, a null purchase price drops buy and a zero sell price stays', () => {
    const ball = build(item('poke-ball'), [
      price('poke-ball', 'scarlet-violet', 200, 50),
      price('poke-ball', 'red-blue', 200, 100),
      price('poke-ball', 'diamond-pearl', null, 0),
      price('poke-ball', 'x-y', 200, null),
    ]);
    expect(ball.price).toEqual({ buy: 200, sell: 50 });
    expect(ball.history!['red-blue']!.price).toEqual({ buy: 200, sell: 100 });
    expect(ball.history!['diamond-pearl']!.price).toEqual({ sell: 0 });
    expect(ball.history!['x-y']!.price).toEqual(marker('no-source'));
    expect(ball.history!['ruby-sapphire']!.price).toEqual(marker('no-source'));
    expect(ball.history!['scarlet-violet']).not.toHaveProperty('price');
  });

  test('price: an item with no scarlet-violet row gets no marker anywhere', () => {
    const ball = build(item('master-ball'), [price('master-ball', 'red-blue', null, 0)]);
    expect(ball).not.toHaveProperty('price');
    expect(ball.history!['red-blue']!.price).toEqual({ sell: 0 });
    expect(ball.history!['x-y']).not.toHaveProperty('price');
  });
});

describe('ability history', () => {
  const stench = { id: 'stench', sourceIds: { showdown: 'stench' }, introducedIn: 3, effect: 'now', shortEffect: 'now', flags: [] } as unknown as Ability;
  const build = (redactions = redactionsOf(), record = stench) =>
    buildAbilityHistory({ stench: record }, groups, {}, redactions)['stench']!;

  test('holds the text of each generation from its introduction on', () => {
    const history = build().history!;
    expect(history['ruby-sapphire']!.shortEffect).toBe('No competitive use.');
    expect(history).not.toHaveProperty('red-blue');
  });

  test("PokeAPI's change row is the effect before the game it names", () => {
    const changes = [{ versiongroup: { name: 'emerald' }, ability: { name: 'stench' }, abilitychangeeffecttexts: [{ effect: 'before Emerald' }] }];
    const record = { ...stench, sourceIds: { showdown: 'stench', pokeapi: 'stench' } };
    const history = buildAbilityHistory({ stench: record }, groups, {}, redactionsOf(), changes)['stench']!.history!;
    expect(history['ruby-sapphire']!.effect).toBe('before Emerald');
    expect(history['diamond-pearl']!.effect).not.toBe('before Emerald');
  });

  test('a redacted field leaves every overlay', () => {
    const history = build(redactionsOf('ability:stench:shortEffect'), { ...stench, shortEffect: undefined }).history!;
    expect(Object.values(history).filter(o => 'shortEffect' in o)).toEqual([]);
  });
});

describe('item buy prices from a raw table (ADR 0005)', () => {
  const source = (rows: Record<string, number | null>): BuySource => ({ name: 'almars', groups: ['x-y'], buy: id => rows[id] });
  const buildWith = (record: Item, rows: RawItemPrice[], table: BuySource) =>
    buildItemHistory({ [record.id]: record }, groups, presence, moves, pricesOf(record, rows, [table]), redactionsOf())[record.id]!;
  const ball = item('ultra-ball', { price: { buy: 800, sell: 200 } });

  test('a group with no PokeAPI row gets the table\'s buy price and no sell price', () => {
    expect(buildWith(ball, [price('ultra-ball', 'scarlet-violet', 800, 200)], source({ 'ultra-ball': 600 })).history!['x-y']!.price).toEqual({ buy: 600 });
  });

  test('where PokeAPI has a row, the table wins on buy and PokeAPI keeps sell', () => {
    const rows = [price('ultra-ball', 'scarlet-violet', 800, 200), price('ultra-ball', 'x-y', 1200, 600)];
    expect(buildWith(ball, rows, source({ 'ultra-ball': 1000 })).history!['x-y']!.price).toEqual({ buy: 1000, sell: 600 });
  });

  test('an item the table says is not sold keeps the marker where nothing else prices it', () => {
    expect(buildWith(ball, [price('ultra-ball', 'scarlet-violet', 800, 200)], source({ 'ultra-ball': null })).history!['x-y']!.price).toEqual(marker('no-source'));
  });

  test('an item the table has no row for is left as it was', () => {
    expect(buildWith(ball, [price('ultra-ball', 'scarlet-violet', 800, 200)], source({})).history!['x-y']!.price).toEqual(marker('no-source'));
  });
});
