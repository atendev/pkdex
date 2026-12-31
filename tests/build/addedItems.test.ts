import { expect, test } from 'bun:test';
import { DropMaterialsSchema } from '../../scripts/build/items';
import table from '../../tables/added-items.json';
import arceus from '../../tables/pkhex-arceus-items.json';
import za from '../../tables/za-textport-items.json';
import pages from '../../tables/description-pages.json';

const entries = DropMaterialsSchema.parse(table).entries;
const byId = new Map(entries.map(e => [e.id, e]));

test('every added item has a unique id, a category and the generation of its game', () => {
  expect(byId.size).toBe(entries.length);
  expect(entries.filter(e => e.introducedIn === 8)).toHaveLength(135);
  expect(entries.filter(e => e.introducedIn === 9)).toHaveLength(75);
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

test('the other plush colours carry their own effect at each level', () => {
  const effects = (colour: string) => [1, 2, 3].map(level => byId.get(`${colour}-canari-plush-lv-${level}`)!.plushEffect);
  expect(effects('gold').map(e => e!.prizeMultiplier)).toEqual([1.15, 1.299, 1.5]);
  expect(effects('green').map(e => e!.playerHp)).toEqual([150, 200, 250]);
  expect(effects('blue').map(e => e!.catchBonus)).toEqual([0.1, 0.2, 0.35]);
  expect(effects('pink')[0]).toEqual({ smallCrystalShards: { min: 2, max: 4 }, largeCrystalShards: { min: 8, max: 12 } });
});

test('each Cherished Ring is its own item, and the Legends: Arceus Snowball is not the held one', () => {
  expect([1, 2].map(n => byId.get(`cherished-ring-${n}`)!.name)).toEqual(['Cherished Ring', 'Cherished Ring']);
  expect(arceus.entries.find(e => e.id === 1689)?.item).toBe('snowball-hisui');
});

test('a description page read as the DLC names an item of the DLC', () => {
  const dlc = Object.entries(pages.item).filter(([, ref]) => typeof ref !== 'string' && 'group' in ref).map(([id]) => id);
  expect(dlc.length).toBeGreaterThan(0);
  expect(dlc.map(id => byId.get(id)?.versionGroup)).toEqual(dlc.map(() => 'mega-dimension'));
});

test('each Legends: Arceus item has a description page, but the recipes and two key items', () => {
  const without = entries.filter(e => e.introducedIn === 8 && !Object.hasOwn(pages.item, e.id)).map(e => e.id);
  expect(without.filter(id => !id.startsWith('recipe-'))).toEqual(['poke-ball-key-item', 'pokedex']);
});
