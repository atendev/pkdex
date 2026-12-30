import { describe, expect, test } from 'bun:test';
import { checkPretContests, decodeEmeraldBerries, decodePlatinum, type PretContestData } from '../../scripts/history/pretContests';

const berry = `
    [ITEM_CHERI_BERRY - FIRST_BERRY_INDEX] =
    {
        .name = _("CHERI"),
        .maxYield = 3,
        .minYield = 2,
        .stageDuration = 3,
        .spicy = 10,
        .dry = 0,
        .sweet = 0,
        .bitter = 0,
        .sour = 0,
        .smoothness = 25,
    },
    [ITEM_CHERI_BERRY - FIRST_BERRY_INDEX] = {.difficulty = 50},`;

describe('the pret Berry and contest tables', () => {
  test('reads a Generation 3 Berry as total hours and positive flavors, past the crush table', () => {
    expect(decodeEmeraldBerries(berry)).toEqual({ 'cheri-berry': { hours: 12, yield: { min: 2, max: 3 }, flavors: { spicy: 10 }, smoothness: 25 } });
  });

  test('numbers a Generation 4 move by its place in the move list', () => {
    const data = JSON.stringify({ contest: { effect: 'CONTEST_EFFECT_BASIC', type: 'CONTEST_TYPE_TOUGH' } });
    expect(decodePlatinum([['res/moves/pound/data.json', data]], 'MOVE_NONE\nMOVE_POUND\n').contests).toEqual({ '1': { effect: 'BASIC', type: 'tough' } });
  });

  const pret = (effect: string): PretContestData => ({
    berries: { e: {}, pt: {} },
    contests: { e: { '1': { effect: 'A', type: 'tough' }, '2': { effect, type: 'tough' } }, pt: {} },
  });
  const moves = [{ id: 'pound', num: 1 }, { id: 'karate-chop', num: 2 }];
  const built = { pound: { contest: { type: 'tough' as const, effect: 1 } }, 'karate-chop': { contest: { type: 'tough' as const, effect: 2 } } };

  test('fails when one engine effect stands for two shipped effects', () => {
    expect(() => checkPretContests(pret('B'), moves, built)).not.toThrow();
    expect(() => checkPretContests(pret('A'), moves, built)).toThrow('one to one');
  });
});
