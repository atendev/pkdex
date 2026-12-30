import { describe, expect, test } from 'bun:test';
import { extractOldNames, extractPocketRows } from '../../scripts/history/bulbapediaNames';
import { addNameHistory } from '../../scripts/history/nameOverlays';

describe('older names on an entity page', () => {
  test('a spelling is dated by a generation, a game or a range', () => {
    expect(extractOldNames("'''High Jump Kick''' (Japanese: '''x'''), spelled '''Hi Jump Kick''' prior to [[Pokémon X and Y]], is a move."))
      .toEqual([{ name: 'Hi Jump Kick', from: 1, to: 5 }]);
    expect(extractOldNames("'''Vise Grip''', spelled '''ViceGrip''' from [[Generation]]s {{gen|I}} to {{gen|V}} and '''Vice Grip''' from Generations {{gen|VI}} to {{gen|VII}}, is a move."))
      .toEqual([{ name: 'ViceGrip', from: 1, to: 5 }, { name: 'Vice Grip', from: 6, to: 7 }]);
    expect(extractOldNames("The '''Elixir''', spelled '''Elixer''' in the [[Generation I]] and {{gen|II}} games, is an item."))
      .toEqual([{ name: 'Elixer', from: 1, to: 2 }]);
    expect(extractOldNames("The '''Secret Medicine''', called '''Secret Potion''' until {{g|Brilliant Diamond and Shining Pearl}} and formatted as '''SecretPotion''' prior to [[Generation VI]], is an item."))
      .toEqual([{ name: 'Secret Potion', from: 1, to: 7 }, { name: 'SecretPotion', from: 1, to: 5 }]);
  });

  test('a spelling nothing dates by a generation is not read', () => {
    expect(extractOldNames("The '''Apricorn''', also known as the '''Brown Apricorn''', is an item.")).toEqual([]);
    expect(extractOldNames("'''Conversion 2''', formatted as '''Conversion2''' prior to [[Pokémon Stadium 2]], is a move.")).toEqual([]);
  });
});

describe('bag rows of an item page', () => {
  test('each generation gives a pocket, a per-game row names its groups and another game\'s row is left out', () => {
    const rows = extractPocketRows(`{{ItemInfobox/BagRow|I|Items|colorscheme=Medicine}}
      {{ItemInfobox/BagRow|III|Berry Pouch|group={{gameabbrev3|FRLG}}|pocket=Berries Pocket}}
      {{ItemInfobox/BagRow|III|Berries|group={{gameabbrev3|RSE}}}}
      {{ItemInfobox/BagRowBottom|IX|Mega Stones|game=ZA}}`, 'potion');
    expect(rows).toEqual([
      { generation: 1, pocket: 'misc' },
      { generation: 3, groups: ['firered-leafgreen'], pocket: 'berries' },
      { generation: 3, groups: ['ruby-sapphire', 'emerald'], pocket: 'berries' },
    ]);
  });

  test('an unknown pocket fails', () => {
    expect(() => extractPocketRows('{{ItemInfobox/BagRow|IV|Stuff}}', 'potion')).toThrow('no pocket for "Stuff"');
  });
});

describe('name and pocket history', () => {
  const groups = { 'gold-silver': { generation: 2 }, 'x-y': { generation: 6 }, xd: { generation: 3 } };
  const potion = { id: 'potion', name: 'Potion', introducedIn: 1, pocket: 'medicine' };

  test('a group holds the older name and pocket where they differ, and a side game reads no-source', () => {
    const built = addNameHistory('item', { potion }, [{
      id: 'potion', revision: 1,
      oldNames: [{ name: 'Old Potion', from: 1, to: 5 }],
      pockets: [{ generation: 2, pocket: 'misc' }, { generation: 6, pocket: 'medicine' }],
    }], groups, {});
    expect((built.potion as { history?: unknown }).history).toEqual({
      'gold-silver': { name: 'Old Potion', pocket: 'misc' },
      xd: { name: 'Old Potion', pocket: { missing: 'no-source', note: expect.any(String) } },
    });
  });

  test('an item with no page keeps its pocket in the main games', () => {
    const built = addNameHistory('item', { potion }, [], { 'gold-silver': groups['gold-silver'] }, {});
    expect(built.potion).toBe(potion);
  });
});
