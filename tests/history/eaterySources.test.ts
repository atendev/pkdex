import { describe, expect, test } from 'bun:test';
import { extractPaldeaEateries } from '../../scripts/history/bulbapediaEateries';
import { extractBuffet, extractCafeRewards, extractFoodCourtRewards } from '../../scripts/history/bulbapediaEateryRewards';
import { extractSerebiiCafeRewards, extractSerebiiCafes, extractSerebiiFoodCourt } from '../../scripts/history/eateryChecksSource';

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

describe('reward pages', () => {
  test('read a café reward with its towns', () => {
    const wikitext = `===Rewards===
{{Itemlist|Exp. Candy S|From the Café Master (randomly chosen, Motostoke or Hammerlocke only)|Sw=yes}}
{{Itemlist|Sachet|From the Café Master (randomly chosen)|Sw=yes}}
==Trainers==`;
    expect(extractCafeRewards(wikitext, 'x')).toEqual([{ item: 'exp-candy-s', towns: ['Motostoke', 'Hammerlocke'] }, { item: 'sachet' }]);
  });

  test('read a course prize with its count and game', () => {
    const wikitext = `==Items==
===Mauville Ramen Bowl===
{{Itemlist|Big Nugget|Reward for finishing the course in exactly 8 turns|OR=yes|AS=yes|display=[[Big Nugget]] ×2}}
{{Itemlist|Deep Sea Scale|Reward for finishing the course in exactly 8 turns and defeating all 8 Trainers|AS=yes}}
==Layout==`;
    expect(extractFoodCourtRewards(wikitext, 'x')).toEqual([
      { meal: 'Mauville Ramen Bowl', item: 'Big Nugget', count: 2, turns: 8, allTrainersBeaten: false, random: false, games: ['OR', 'AS'] },
      { meal: 'Mauville Ramen Bowl', item: 'Deep Sea Scale', count: 1, turns: 8, allTrainersBeaten: true, random: false, games: ['AS'] },
    ]);
  });

  test('refuse a buffet page without its tables, and a short Serebii page', () => {
    expect(() => extractBuffet('', 'x')).toThrow('no table with a Dish column');
    expect(() => extractSerebiiFoodCourt('<html></html>')).toThrow('0 meals read');
    expect(() => extractSerebiiCafeRewards('<html></html>', 'wyndon')).toThrow('0 café rewards read');
  });
});
