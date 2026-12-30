import { describe, expect, test } from 'bun:test';
import { unreproducedNpcRows, type BerryTastes } from '../../scripts/build/contestFoods';
import { extractPokeblockNpcResults } from '../../scripts/history/bulbapediaCooking';

const taste = (flavor: string) => ({ taste: [{ versionGroups: ['ruby-sapphire', 'emerald'], flavors: { [flavor]: 10 } }] });
const berries: Record<string, BerryTastes> = {
  'cheri-berry': taste('spicy'), 'pecha-berry': taste('sweet'), 'rawst-berry': taste('bitter'), 'aspear-berry': taste('sour'),
  'spelon-berry': taste('spicy'),
};
const block = (color: string, level: number) => ({ color, level });

describe('the Pokéblock NPC table', () => {
  test('keeps only the blocks the shipped constants do not give', () => {
    const red = block('red', 12);
    // The player's Cheri with Aspear, then Rawst, then Pecha.
    const rows = [{ berry: 'Cheri Berry', blocks: [red, red, red] }];
    expect(unreproducedNpcRows(rows, berries)).toEqual([]);
    expect(unreproducedNpcRows([{ berry: 'Cheri Berry', blocks: [block('red', 13), red, red] }], berries))
      .toEqual([{ berry: 'Cheri Berry', blender: 'one-npc', color: 'red', level: 13 }]);
  });

  test('reads the color at the level column, and no Blend Master cell from an N/A', () => {
    const wikitext = '===Blending with non-playable characters===\n{| class="x"\n! Lvl at 100\n|-\n| 1\n| x\n| [[Cheri Berry]]\n| Red || 12 || Gold/Purple{{tt|*|x}} || 51 || Gray || 36\n| N/A\n|}';
    expect(extractPokeblockNpcResults(wikitext, 'x')).toEqual([{ berry: 'Cheri Berry', blocks: [block('red', 12), block('gold', 51), block('gray', 36)] }]);
  });
});
