import { describe, expect, test } from 'bun:test';
import { streakRanges } from '../../scripts/build/battleFacilityTrainers';
import { checkAgainstPret, codeEvs, joiner, keySets, trainerPools, type FacilityNames } from '../../scripts/build/battleFacilitySets';
import type { FacilitySet } from '../../src/records';

const same = (name: string) => name;
const names: FacilityNames = { forme: same, item: same, move: same, ability: same, species: same };
const gyarados = (heldItem: string): FacilitySet => ({ forme: 'gyarados', heldItem, moves: ['bite', 'surf'], nature: 'adamant', evs: { hp: 252, atk: 252 } });
const pret = (item: string) => ({ species: 'gyarados', moves: ['surf', 'bite'], item, nature: 'adamant', trained: ['hp', 'attack'] });

describe('battle facility sets', () => {
  test('turns 252 into 255 where the code gives it, and counts', () => {
    expect(codeEvs({ hp: 252, atk: 252 }, ['hp', 'attack'], 'x')).toEqual({ evs: { hp: 255, atk: 255 }, raised: 2 });
    expect(codeEvs({ hp: 170, atk: 170, spe: 170 }, ['hp', 'attack', 'speed'], 'x').raised).toBe(0);
    expect(() => codeEvs({ hp: 252, atk: 252, spe: 6 }, ['hp', 'attack'], 'x')).toThrow('the game trains');
    expect(() => codeEvs({ hp: 252 }, ['hp'], 'x')).not.toThrow();
    expect(() => codeEvs({ hp: 100 }, ['hp'], 'x')).toThrow('gives 255');
  });

  test('joins a set on forme and moves, then on item', () => {
    const join = joiner(keySets([gyarados('leftovers'), gyarados('lum-berry')]));
    expect(join({ forme: 'gyarados', moves: ['surf', 'bite'], heldItem: 'lum-berry' })).toBe('gyarados-2');
    expect(join({ forme: 'gyarados', moves: ['surf', 'bite'], heldItem: 'sitrus-berry' })).toBeUndefined();
  });

  test('takes pret\'s value only for a recorded conflict', () => {
    const sets = keySets([gyarados('leftovers')]);
    expect(() => checkAgainstPret(sets, [pret('lum-berry')], names, () => false, 'emerald')).toThrow('unrecorded conflict');
    const checked = checkAgainstPret(sets, [pret('lum-berry')], names, () => true, 'emerald');
    expect(checked).toMatchObject({ keys: ['gyarados-1'], raised: 2, conflicts: [expect.stringContaining('heldItem')] });
    expect(sets[0]![1].heldItem).toBe('lum-berry');
  });

  test('gives a trainer whose list crosses the high-tier mark two pools', () => {
    const high = (key: string) => key === 'mew-1';
    const trainer = (number: number) => ({ number });
    expect(trainerPools([{ trainer: trainer(1), sets: ['abra-1'] }, { trainer: trainer(2), sets: ['abra-1', 'mew-1'] }, { trainer: trainer(3), sets: ['mew-1'] }], high)).toEqual([
      { trainers: [trainer(1)], sets: ['abra-1'] },
      { when: { level: 50 }, trainers: [trainer(2)], sets: ['abra-1'] },
      { when: { level: 'open' }, trainers: [trainer(2)], sets: ['abra-1', 'mew-1'] },
      { when: { level: 'open' }, trainers: [trainer(3)], sets: ['mew-1'] },
    ]);
  });
});

test('joins neighbouring streak columns, and leaves the last one open', () => {
  expect(streakRanges(['Name', '1-7', '8-14', '15-21', '22+'], { cells: ['Jim', '✔', '✔', '', '✓'], anchors: [] })).toEqual([{ min: 1, max: 14 }, { min: 22 }]);
});
