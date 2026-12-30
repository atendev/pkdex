import { describe, expect, test } from 'bun:test';
import { checkPkhexDonutBerries, STARS } from '../../scripts/build/cooking';

const page = (title: string, flavors: number[]) => ({ title, donut: { flavors, levelBoost: 1, calories: 60 } });
const row = (item: number, sweet: number, spicy: number) => ({ item, sweet, spicy, sour: 0, bitter: 0, fresh: 0, levelBoost: 1, calories: 60 });
const pages = [page('Cheri Berry', [0, 10, 0, 0, 0]), page('Hyper Cheri Berry', [0, 40, 0, 0, 0])];
const items = new Map([[149, 'cheri-berry']]);
const none = () => false;

describe('the PKHeX donut Berry check', () => {
  test('passes equal values, the unmapped Hyper row included', () => {
    expect(checkPkhexDonutBerries(pages, [row(149, 0, 10), row(2651, 0, 40)], items, none)).toEqual(pages);
  });

  test('fails a difference that no exception records', () => {
    expect(() => checkPkhexDonutBerries(pages, [row(149, 0, 15)], items, none)).toThrow('history-conflicts');
    expect(() => checkPkhexDonutBerries(pages, [row(2651, 0, 45)], items, none)).toThrow('no Hyper Berry page');
  });

  test("ships PKHeX's number for a recorded difference", () => {
    const [cheri] = checkPkhexDonutBerries(pages, [row(149, 0, 15)], items, key => key === 'item:cheri-berry:donut:mega-dimension');
    expect(cheri!.donut.flavors).toEqual([0, 15, 0, 0, 0]);
  });
});

test('the third donut star is 350 total flavor, not the 360 of PKHeX', () => {
  expect(STARS[2]).toEqual({ stars: 3, flavorScore: 350, multiplier: 1.3 });
});
