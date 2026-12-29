import { expect, test } from 'bun:test';
import { DropMaterialsSchema } from '../../scripts/build/items';
import table from '../../tables/added-items.json';
import arceus from '../../tables/pkhex-arceus-items.json';
import za from '../../tables/za-textport-items.json';

const entries = DropMaterialsSchema.parse(table).entries;
const byId = new Map(entries.map(e => [e.id, e]));

test('every added item has a unique id, a category and the generation of its game', () => {
  expect(byId.size).toBe(entries.length);
  expect(entries.filter(e => e.introducedIn === 8)).toHaveLength(134);
  expect(entries.filter(e => e.introducedIn === 9)).toHaveLength(42);
});

test('every Arceus item number but the unreleased Strange Ball has an item', () => {
  expect(arceus.unmapped.map(u => u.id)).toEqual([1785]);
});

test('Seed of Mastery is one record for both games', () => {
  expect(byId.has('seed-of-mastery')).toBe(false);
  expect(za.entries.find(e => e.id === 2558)?.item).toBe('seed-of-mastery');
});

test('each plush level is its own item', () => {
  const red = [1, 2, 3].map(level => byId.get(`red-canari-plush-lv-${level}`)!);
  expect(red.map(e => [e.name, e.level, e.plushEffect])).toEqual([1, 2, 3].map(level => ['Red Canari Plush', level, { expBonus: level * 5 / 100 }]));
});

test('a Generation 9 item with no Legends: Z-A group fails', () => {
  const [pebble] = entries.filter(e => e.id === 'pebble');
  const { versionGroup: _, ...bare } = pebble!;
  expect(DropMaterialsSchema.safeParse({ about: 'x', entries: [bare] }).success).toBe(false);
});
