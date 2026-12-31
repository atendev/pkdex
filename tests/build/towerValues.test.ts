import { describe, expect, test } from 'bun:test';
import { joinTowers, type TowerInput } from '../../scripts/build/towerValues';
import { gatherModes } from '../../scripts/build/trainerBattles';
import type { UnnumberedBattle } from '../../scripts/build/trainers';
import { fireRedTrainerTower, type PretTowerTrainer } from '../../scripts/history/pretTowers';

const battle = (course: string, member: Record<string, unknown> = {}) => ({
  games: ['firered'], facility: 'trainer-tower', edition: 'international',
  trainers: [{ class: 'twins', name: 'Jen & Kira', teams: [{ when: { course, floors: { min: 1, max: 1 } }, prize: { amount: 0 }, members: [{ forme: 'jolteon', ...member }] }] }],
}) as unknown as UnnumberedBattle;

const flat = { hp: 1, atk: 2, def: 3, spa: 4, spd: 5, spe: 6 };
const row: PretTowerTrainer = {
  facility: 'trainer-tower', course: 'double', floor: 1, class: 'TWINS',
  party: [{ species: 'JOLTEON', item: 'QUICK_CLAW', moves: ['TACKLE'], ivs: flat, evs: flat, abilityNum: 0, personality: 103, otId: 0, friendship: 200 }],
};
const input: TowerInput = {
  trainers: [row], classes: { TWINS: ['twins'] }, names: { moves: {}, items: {}, species: {} },
  forme: () => ({ num: 135, abilities: ['voltabsorb'] }), species: { jolteon: { num: 135 } }, moves: new Set(['tackle']), items: new Set(['quick-claw', 'sitrus-berry']), recorded: () => false,
};

describe('pret tower values', () => {
  test('are added to the team that joins on mode, floor, class and species', () => {
    const { battles, unjoined } = joinTowers([battle('double')], input);
    expect(unjoined).toEqual([]);
    expect(battles[0]!.trainers[0]!.teams[0]!.members[0]).toMatchObject({ nature: 'adamant', heldItem: 'quick-claw', moves: ['tackle'], friendship: 200, ivs: flat });
  });

  test('a held item pret contradicts fails unless it is recorded', () => {
    const contradicted = [battle('double', { heldItem: 'sitrus-berry' })];
    expect(() => joinTowers(contradicted, input)).toThrow('trainer:trainer-tower-jen-kira:heldItem:firered-leafgreen');
    const { battles } = joinTowers(contradicted, { ...input, recorded: () => true });
    expect(battles[0]!.trainers[0]!.teams[0]!.members[0]!.heldItem).toBe('quick-claw' as never);
  });

  test('a team with no pret row ships as the page gives it, and is named', () => {
    expect(joinTowers([battle('single')], input).unjoined).toEqual(['trainer-tower Jen & Kira single floor 1: joins nothing']);
  });

  test('a Double Battle floor is one opponent with a Pokémon from each trainer', () => {
    const mon = (species: string) => `.species = SPECIES_${species}, .moves = {MOVE_TACKLE},`;
    const sets = `const struct TrainerTowerFloor sTrainerTowerFloor_Test = {
    .challengeType = CHALLENGE_TYPE_DOUBLE,
    .facilityClass = FACILITY_CLASS_TWINS, ${mon('JOLTEON')}
    .facilityClass = FACILITY_CLASS_TWINS, ${mon('ESPEON')}
};
const struct TrainerTowerFloor * const gTrainerTowerFloors[][1] = {
    [CHALLENGE_TYPE_DOUBLE] = { &sTrainerTowerFloor_Test },
};`;
    const code = `sSingleBattleChallengeMonIdxs[][2] = { {0, 0} };
sDoubleBattleChallengeMonIdxs[][2] = { {0, 0} };
sKnockoutChallengeMonIdxs[][3] = { {0, 0, 0} };`;
    expect(fireRedTrainerTower(sets, code).map(t => [t.class, t.party.map(m => m.species)])).toEqual([['TWINS', ['JOLTEON', 'ESPEON']]]);
  });
});

test('the modes of one trainer are teams of one battle', () => {
  const [one, ...rest] = gatherModes([battle('single'), battle('double', { level: 5 })]);
  expect(rest).toEqual([]);
  expect(one!.trainers[0]!.teams.map(t => t.when?.course)).toEqual(['single', 'double'] as never);
});

test('every mode and tournament is named in the condition table', async () => {
  const table = await Bun.file('tables/trainer-conditions.json').json() as { pages: Record<string, Record<string, { course?: string }>>; tournaments: Record<string, string[]> };
  const courses = (page: string) => Object.values(table.pages[page]!).map(c => c.course);
  expect(courses('Trainer Hill')).toEqual(['normal', 'variety', 'unique', 'expert']);
  expect(courses('Trainer Tower')).toEqual(['single', 'double', 'knockout', 'mixed']);
  expect([...new Set(Object.values(table.tournaments).flat())].sort()).toEqual([
    'battle-between-legendary-pokemon', 'challenge-the-champion-lance', 'champions', 'driftveil', 'gathered-gym-leader', 'hoenn-leaders', 'japan-representative-challenge-2012', 'johto-leaders',
    'kanto-leaders', 'legendary-rotation-battle', 'mix', 'mix-master', 'sinnoh-leaders', 'type-expert', 'unova-leaders', 'world-leaders', 'you-challenge-the-unova-league-too',
  ]);
});
