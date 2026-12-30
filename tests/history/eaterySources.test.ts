import { describe, expect, test } from 'bun:test';
import { extractPaldeaEateries } from '../../scripts/history/bulbapediaEateries';
import { extractSerebiiCafes } from '../../scripts/history/eateryChecksSource';

const page = `=== Menu ===
==== [[Levincia]], [[Medali]] ====
{|
! Dish !! Cost !! !! Meal Power !! Description
|-
| Miso Soup<br/>x || {{PDollar}}1,100 || img || Egg Power (1)<br>Exp. Point Power: Water || A warm bowl.
|}
==Locations==
{|
! Town !! Spot
|-
| [[Levincia]] || North (×3)
|-
| [[Medali]] || South
|}`;

describe('eatery pages', () => {
  test('read a dish, its towns, a missing level and the branch counts', () => {
    expect(extractPaldeaEateries([{ title: 'Sushi', revision: 1, wikitext: page }])).toEqual([{
      title: 'Sushi',
      branches: [{ town: 'Levincia', count: 3 }, { town: 'Medali', count: 1 }],
      dishes: [{
        name: 'Miso Soup', price: 1100, currency: 'pokedollar', text: 'A warm bowl.', towns: ['Levincia', 'Medali'],
        mealPowers: [{ power: 'Egg Power', level: 1 }, { power: 'Exp. Point Power', type: 'Water' }],
      }],
    }]);
  });

  test('a short Serebii café page is refused', () => {
    expect(() => extractSerebiiCafes('<html></html>')).toThrow('0 menus read');
  });
});
