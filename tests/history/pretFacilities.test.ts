import { describe, expect, test } from 'bun:test';
import { binarySet, binaryTrainer, crystalSets, emeraldSets, emeraldTrainers } from '../../scripts/history/pretFacilities';

const mons = `const struct FacilityMon gMons[] =
{
    [MON_A] = {
        .species = SPECIES_CATERPIE,
        .moves = {MOVE_TACKLE, MOVE_STRING_SHOT, MOVE_NONE, MOVE_NONE},
        .itemTableId = BATTLE_FRONTIER_ITEM_FOCUS_BAND,
        .evSpread = F_EV_SPREAD_ATTACK | F_EV_SPREAD_HP,
        .nature = NATURE_QUIRKY
    },
};`;

describe('pret facility tables', () => {
  test('reads an Emerald set without its empty moves', () => {
    expect(emeraldSets(mons, 'gMons')).toEqual([{
      key: 'MON_A',
      set: { species: 'caterpie', moves: ['tackle', 'string_shot'], item: 'focus_band', nature: 'quirky', trained: ['attack', 'hp'] },
    }]);
  });

  test('expands a trainer\'s list through macros that take arguments', () => {
    const lists = `#define BUGS(last) \\
    MON_A,     \\
    MON_##last##_1
const u16 gList_Lewis[] =
{
    BUGS(B), -1
};`;
    const trainers = 'const struct Trainer gTrainers[] = { [T] = { .facilityClass = FACILITY_CLASS_BUG_CATCHER, .trainerName = _("X"), .monSet = gList_Lewis }, };';
    expect(emeraldTrainers(trainers, lists, 'gTrainers', ['MON_A', 'MON_B_1'])).toEqual([{ class: 'bug_catcher', sets: [0, 1] }]);
  });

  test('reads a binary trainer', () => {
    expect(binaryTrainer(new Uint8Array([2, 0, 2, 0, 1, 0, 5, 1]), 'test')).toEqual({ class: '2', sets: [1, 261] });
  });

  test('refuses a Crystal table without its ten groups', () => {
    expect(() => crystalSets('')).toThrow('0 level groups');
  });
});

test('reads a Generation 4 set record, leaving out empty moves', () => {
  const record = new Uint8Array([1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0b11, 2, 3, 0, 0, 0]);
  const name = (n: number) => `n${n}`;
  expect(binarySet(record, { species: name, moves: name, items: name, natures: name }, 'test')).toEqual({ species: 'n1', moves: ['n1'], item: 'n3', nature: 'n2', trained: ['hp', 'attack'] });
});
