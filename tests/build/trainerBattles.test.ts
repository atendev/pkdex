import { describe, expect, test } from 'bun:test';
import { blockToBattle, buildTrainers, mergeBattles, type TrainerContext } from '../../scripts/build/trainerBattles';
import type { TrainerBlock } from '../../scripts/history/bulbapediaTrainers';

const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-');
const context: TrainerContext = {
  notes: { notes: {}, ignored: [], unstated: ['Autumn only'] },
  forme: dex => (dex === '624' ? 'pawniard' : undefined),
  item: slug, move: slug, ability: slug, type: slug,
  location: name => (name === 'Unova Route 9' ? 'unova-route-9' : undefined),
  facility: () => undefined,
  games: () => undefined,
  place: () => undefined,
};

const difficulty = (easy: number, challenge: number) => `${easy} in Easy Mode, ${challenge} in Challenge Mode`;
const zeke: TrainerBlock = {
  kind: 'row', headings: ['Trainers'], game: 'B2W2',
  trainers: [{ class: 'Biker', name: 'Zeke', prize: [{ v: '1,376', note: difficulty(1248, 1504) }], mons: [{ dex: '624', gender: [{ v: 'M' }], level: [{ v: '43', note: difficulty(39, 47) }] }] }],
};
const at = (block: TrainerBlock) => blockToBattle(block, 'Unova Route 9', context);
const team = (amount: number, level: number) => ({ prize: { amount, currency: 'pokedollar' as const }, members: [{ forme: 'pawniard' as never, level, gender: 'M' as const }] });

describe('a trainer block as a battle', () => {
  test('builds the Black 2 Biker Zeke with one team per difficulty', () => {
    expect(at(zeke)).toEqual({
      battle: {
        games: ['black-2', 'white-2'] as never, location: 'unova-route-9' as never,
        trainers: [{ class: 'biker', name: 'Zeke', teams: [
          { when: { difficulty: 'easy' }, ...team(1248, 39) },
          { when: { difficulty: 'challenge' }, ...team(1504, 47) },
          team(1376, 43),
        ] }],
      },
      dropped: [],
    });
  });

  test('reads a starter caption as the choice of the player, and one team per caption becomes one battle', () => {
    const captioned = (caption: string) => {
      const result = at({ ...zeke, kind: 'party', caption, trainers: [{ class: 'Rival', name: 'Hugh', prize: [], mons: [{ dex: '624' }] }] });
      if (!('battle' in result)) throw new Error(result.reason);
      return { kind: 'party' as const, battle: result.battle, group: 'Aspertia City' };
    };
    const [battle, ...rest] = mergeBattles([captioned('Tepig'), captioned('Snivy')], () => false);
    expect(rest).toEqual([]);
    expect(battle!.trainers[0]!.teams.map(team => team.when)).toEqual([{ starter: 'tepig' as never }, { starter: 'snivy' as never }]);
  });

  test('lists a block that names no game, or a Pokémon that is not known', () => {
    expect(at({ ...zeke, game: undefined })).toEqual({ reason: 'no game stated' });
    expect(at({ ...zeke, trainers: [{ ...zeke.trainers[0]!, mons: [{ dex: '1' }] }] })).toEqual({ reason: 'unknown Pokémon 1' });
  });

  test('fails on a note no table holds, and leaves out a team whose condition cannot be expressed', () => {
    const noted = (note: string): TrainerBlock => ({ ...zeke, trainers: [{ ...zeke.trainers[0]!, notes: [note] }] });
    expect(() => at(noted('On a full moon'))).toThrow('On a full moon');
    expect(at(noted('Autumn only'))).toEqual({ reason: 'condition that cannot be expressed: Autumn only' });
  });
});

describe('the same battle twice', () => {
  const built = (block: TrainerBlock, kind: 'row' | 'party') => {
    const result = at(block);
    if (!('battle' in result)) throw new Error(result.reason);
    return { kind, battle: result.battle };
  };
  const other: TrainerBlock = { ...zeke, trainers: [{ ...zeke.trainers[0]!, prize: [{ v: '1,400' }], mons: [{ dex: '624', level: [{ v: '43', note: difficulty(39, 47) }] }] }] };

  test('becomes one record where the values agree', () => {
    expect(mergeBattles([built(zeke, 'row'), built(zeke, 'party')], () => false)).toHaveLength(1);
  });

  test('fails on a conflict that is not recorded, and takes the team block where it is', () => {
    const both = [built(zeke, 'row'), built(other, 'party')];
    expect(() => mergeBattles(both, () => false)).toThrow('unrecorded trainer conflict');
    const [merged] = mergeBattles(both, key => key === 'unova-route-9|Zeke|prize');
    expect(merged!.trainers[0]!.teams.at(-1)!.prize).toEqual({ amount: 1400, currency: 'pokedollar' });
  });
});

describe('the trainer files', () => {
  test('are written per version group, and every block that is no battle is listed', () => {
    const { files, classes, ids, leftovers } = buildTrainers({
      pages: [{ title: 'Unova Route 9', blocks: [zeke, { ...zeke, game: undefined }], skipped: { 'team without Pokémon': 2 } }],
      context, ids: {}, recorded: () => false, versionGroup: () => 'black-2-white-2',
    });
    expect(files.map(([path]) => path)).toEqual(['trainers/black-2-white-2/index.json', 'trainers/black-2-white-2/1.json', 'trainers/classes.json']);
    expect(classes).toEqual({ biker: 'Biker' });
    expect(Object.keys(ids)).toEqual(['unova-route-9-biker-zeke']);
    expect(leftovers).toEqual([{ page: 'Unova Route 9', reason: 'team without Pokémon', count: 2 }, { page: 'Unova Route 9', reason: 'no game stated', count: 1 }]);
  });
});
