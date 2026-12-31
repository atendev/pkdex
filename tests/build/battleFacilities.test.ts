import { describe, expect, test } from 'bun:test';
import { factoryIvs } from '../../scripts/build/battleFacilities';
import { cellClass, streakRanges } from '../../scripts/build/battleFacilityTrainers';
import { checkAgainstPret, codeEvs, EV_SHARE, joiner, keySets, trainerPools, type FacilityNames } from '../../scripts/build/battleFacilitySets';
import type { FacilitySet } from '../../src/records';

const same = (name: string) => name;
const names: FacilityNames = { forme: same, item: same, move: same, ability: same, species: same };
const gyarados = (heldItem: string): FacilitySet => ({ forme: 'gyarados', heldItem, moves: ['bite', 'surf'], nature: 'adamant', evs: { hp: 252, atk: 252 } });
const pret = (item: string) => ({ species: 'gyarados', moves: ['surf', 'bite'], item, nature: 'adamant', trained: ['hp', 'attack'] });

describe('battle facility sets', () => {
  test('turns 252 into 255 where the code gives it, and counts', () => {
    expect(codeEvs({ hp: 252, atk: 252 }, ['hp', 'attack'], EV_SHARE.gen3, 'x')).toEqual({ evs: { hp: 255, atk: 255 }, raised: 2, single: 0 });
    expect(codeEvs({ hp: 170, atk: 170, spe: 170 }, ['hp', 'attack', 'speed'], EV_SHARE.gen3, 'x').raised).toBe(0);
    expect(() => codeEvs({ hp: 252, atk: 252, spe: 6 }, ['hp', 'attack'], EV_SHARE.gen4, 'x')).toThrow('the game trains');
  });

  test('gives one trained stat what that game stores', () => {
    expect(codeEvs({ hp: 255 }, ['hp'], EV_SHARE.gen3, 'x')).toEqual({ evs: { hp: 254 }, raised: 0, single: 1 });
    expect(codeEvs({ hp: 252 }, ['hp'], EV_SHARE.gen4, 'x')).toEqual({ evs: { hp: 255 }, raised: 1, single: 0 });
    expect(() => codeEvs({ hp: 100 }, ['hp'], EV_SHARE.gen4, 'x')).toThrow('gives 255');
  });

  test('joins no set of one source that states another item, where asked to be strict', () => {
    const sets = keySets([gyarados('leftovers')]);
    const wanted = { forme: 'gyarados', moves: ['surf', 'bite'], heldItem: 'lum-berry' };
    expect(joiner(sets)(wanted)).toBe('gyarados-1');
    expect(joiner(sets, { strict: true })(wanted)).toBeUndefined();
    expect(joiner(sets, { strict: true })({ ...wanted, heldItem: 'leftovers', evs: { atk: 255, hp: 255 } })).toBe('gyarados-1');
  });

  test('fails when two of pret\'s rows join one set', () => {
    expect(() => checkAgainstPret(keySets([gyarados('leftovers')]), [pret('leftovers'), pret('leftovers')], names, () => true, EV_SHARE.gen3, 'emerald')).toThrow('as another row does');
  });

  test('joins a set on forme and moves, then on item', () => {
    const join = joiner(keySets([gyarados('leftovers'), gyarados('lum-berry')]));
    expect(join({ forme: 'gyarados', moves: ['surf', 'bite'], heldItem: 'lum-berry' })).toBe('gyarados-2');
    expect(join({ forme: 'gyarados', moves: ['surf', 'bite'], heldItem: 'sitrus-berry' })).toBeUndefined();
  });

  test('takes pret\'s value only for a recorded conflict', () => {
    const sets = keySets([gyarados('leftovers')]);
    expect(() => checkAgainstPret(sets, [pret('lum-berry')], names, () => false, EV_SHARE.gen3, 'emerald')).toThrow('unrecorded conflict');
    const checked = checkAgainstPret(sets, [pret('lum-berry')], names, () => true, EV_SHARE.gen3, 'emerald');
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

test('drops the sex and clothes a class cell adds', () => {
  expect(['School Kidmale', 'WorkerBlue helmet', 'Furisode GirlPink furisode', 'PKMN Breederfemale', 'PokéManiac'].map(cellClass)).toEqual(['School Kid', 'Worker', 'Furisode Girl', 'Pokémon Breeder', 'PokéManiac']);
});

test('gives the Battle Factory a row for each round, its last trainer apart, and none for the round that reads past the table', () => {
  const rows = factoryIvs([[3, 6], [31, 31]]);
  expect(rows.map(row => [row.battles, row.ivs.hp])).toEqual([[{ min: 1, max: 6 }, 3], [{ min: 7, max: 7 }, 6], [{ min: 8, max: 14 }, 31], [{ min: 22 }, 31]]);
  expect(rows[0]).toMatchObject({ facility: 'battle-factory', streakOf: 'battle-tower' });
});
