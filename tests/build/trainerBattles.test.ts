import { describe, expect, test } from 'bun:test';
import { blockToBattle, buildTrainers, mergeBattles, type TrainerContext } from '../../scripts/build/trainerBattles';
import type { TrainerBlock } from '../../scripts/history/bulbapediaTrainers';

const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-');
const context: TrainerContext = {
  appearance: () => undefined,
  notes: { notes: {}, ignored: [], unstated: ['Autumn only'], headings: {} },
  editions: { pages: {}, tournaments: {} },
  forme: dex => (dex === '624' ? 'pawniard' : undefined),
  item: slug, move: slug, ability: slug, type: slug,
  location: name => (name === 'Unova Route 9' ? 'unova-route-9' : undefined),
  region: () => 'unova',
  facility: () => undefined,
  games: () => undefined,
  place: () => undefined,
};

const noPret = { data: {} as never, table: { classes: {}, moves: {}, items: {}, species: {} }, numberOf: () => 0, species: {}, moves: new Set<string>(), items: new Set<string>() };
const noZa = { data: { rows: [] } as never, forme: () => '', move: () => '', item: () => '', suffixes: {}, partner: 'multi' };
const noTowers = { trainers: [], classes: {}, names: { moves: {}, items: {}, species: {} }, forme: () => ({ num: 0, abilities: [] }), species: {}, moves: new Set<string>(), items: new Set<string>(), recorded: () => false };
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
      under: {},
      dropped: [],
    });
  });

  test('reads a starter caption as the choice of the player, and one team per caption becomes one battle', () => {
    const captioned = (caption: string) => {
      const result = at({ ...zeke, kind: 'party', caption, trainers: [{ class: 'Rival', name: 'Hugh', prize: [], mons: [{ dex: '624' }] }] });
      if (!('battle' in result)) throw new Error(result.reason);
      return { kind: 'party' as const, page: 'Hugh', battle: result.battle, group: 'Aspertia City' };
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
    return { kind, page: kind, battle: result.battle };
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

describe('teams under conditions', () => {
  const rows = (row: Partial<TrainerBlock['trainers'][number]>, caption?: string) => {
    const result = at({ ...zeke, ...(caption && { kind: 'party', caption }), trainers: [{ ...zeke.trainers[0]!, ...row }] });
    if (!('battle' in result)) throw new Error(result.reason);
    return result.battle.trainers[0]!.teams;
  };

  test('puts a caption and a note on the name in one condition, and keeps the difficulty values under it', () => {
    expect(rows({ notes: ['First rematch'] }, 'Tepig').map(t => t.when)).toEqual([
      { starter: 'tepig' as never, rematch: 1, difficulty: 'easy' },
      { starter: 'tepig' as never, rematch: 1, difficulty: 'challenge' },
      { starter: 'tepig' as never, rematch: 1 },
    ]);
  });

  test('gives no team without a condition where every level is noted for one', () => {
    const teams = rows({ prize: [], mons: [{ dex: '624', level: [{ v: '36', note: 'Second rematch' }, { v: '38', note: 'Third rematch' }], item: [{ v: 'Sitrus Berry', note: 'Third rematch' }] }] });
    expect(teams.map(t => [t.when, t.members[0]!.level, t.members[0]!.heldItem as string | undefined])).toEqual([[{ rematch: 2 }, 36, undefined], [{ rematch: 3 }, 38, 'sitrus-berry']]);
  });

  test('gives no team without a condition where the prize is noted for one', () => {
    const teams = rows({ prize: [{ v: '240', note: 'Second rematch' }], mons: [{ dex: '624', level: [{ v: '15' }] }] });
    expect(teams.map(t => t.when)).toEqual([{ rematch: 2 }]);
  });

  test('keeps a team whose level is noted where only its prize is not', () => {
    const teams = rows({ prize: [{ v: '240', note: 'Second rematch' }], mons: [{ dex: '624', level: [{ v: '32', note: 'Second rematch' }, { v: '34', note: 'Third rematch' }] }] });
    expect(teams.map(t => [t.when, t.prize?.amount])).toEqual([[{ rematch: 2 }, 240], [{ rematch: 3 }, undefined]]);
  });

  test('takes the rematches a name and a cell share, and none where they share none', () => {
    const noted = (notes: string[], ...levels: [string, string][]) =>
      rows({ notes, prize: [], mons: [{ dex: '624', level: levels.map(([v, note]) => ({ v, note })) }] }).map(t => [t.when, t.members[0]!.level]);
    const split: [string, string][] = [['31', 'Third rematch'], ['34', 'Fourth rematch onwards']];
    const expected = [[{ rematch: 3 }, 31], [{ rematch: 4, onwards: true as const }, 34]];
    expect(noted(['Third rematch onwards'], ...split)).toEqual(expected);
    expect(noted(['Third and fourth rematch onwards'], ...split)).toEqual(expected);
    // A name that leaves out a rematch its cells note.
    expect(noted(['Third rematch'], ...split)).toEqual(expected);
  });

  test('starts the battles after a first rematch at the second', () => {
    const teams = rows({ prize: [], mons: [{ dex: '624', level: [{ v: '69', note: 'First rematch' }, { v: '73', note: 'Subsequent battles' }] }] });
    expect(teams.map(t => [t.when, t.members[0]!.level])).toEqual([[{ rematch: 1 }, 69], [{ rematch: 2, onwards: true }, 73]]);
  });

  test('reads a sex written as a word or a sign', () => {
    const teams = rows({ prize: [], mons: [{ dex: '624', gender: [{ v: 'female' }] }, { dex: '624', gender: [{ v: '♂' }] }, { dex: '624', gender: [{ v: 'both' }] }] });
    expect(teams[0]!.members.map(m => m.gender)).toEqual(['F', 'M', undefined]);
  });

  test('keeps a value noted for a condition off the team without one', () => {
    const teams = rows({ prize: [], mons: [{ dex: '624', level: [{ v: '43' }], item: [{ v: 'Sitrus Berry', note: 'Second rematch' }] }] });
    expect(teams.map(t => t.members[0]!.heldItem as string | undefined)).toEqual(['sitrus-berry', undefined]);
  });

  test('folds a plain table into the captioned team it repeats', () => {
    const found = (caption?: string) => {
      const result = at({ ...zeke, kind: 'party', ...(caption && { caption }), trainers: [{ class: 'Rival', name: 'Hugh', prize: [], mons: [{ dex: '624' }] }] });
      if (!('battle' in result)) throw new Error(result.reason);
      return { kind: 'party' as const, page: 'Hugh', battle: result.battle, ...(caption && { group: 'Aspertia City' }) };
    };
    expect(mergeBattles([found(), found('Tepig')], () => false)).toHaveLength(1);
  });

  test('takes a name written short and in full as one person', () => {
    const named = (name: string) => {
      const result = at({ ...zeke, trainers: [{ ...zeke.trainers[0]!, name }] });
      if (!('battle' in result)) throw new Error(result.reason);
      return { kind: 'row' as const, page: 'Unova Route 9', battle: result.battle };
    };
    expect(mergeBattles([named('Steven'), named('Steven Stone')], () => false)).toHaveLength(1);
    expect(mergeBattles([named('Steven'), named('Zeke')], () => false)).toHaveLength(2);
  });
});

describe('one person on two pages', () => {
  const found = (page: string, prize: string, moves: string[]) => {
    const result = at({ ...zeke, kind: 'party', trainers: [{ class: 'Leader', name: 'Cheren', prize: [{ v: prize }], mons: [{ dex: '624', level: [{ v: '13' }], moves }] }] });
    if (!('battle' in result)) throw new Error(result.reason);
    return { kind: 'party' as const, page, battle: result.battle };
  };

  test('is one battle, with the values of the page named for the person', () => {
    const [battle, ...rest] = mergeBattles([found('Unova Route 9', '100', ['Bite']), found('Cheren', '200', ['Bite'])], () => true);
    expect(rest).toEqual([]);
    expect(battle!.trainers[0]!.teams[0]!.prize).toEqual({ amount: 200, currency: 'pokedollar' });
  });

  test('takes a team in another order as the same', () => {
    const two = (page: string, order: string[]) => {
      const { battle } = found(page, '100', ['Bite']);
      battle.trainers[0]!.teams[0]!.members = order.map(forme => ({ forme: forme as never, level: 13 }));
      return { kind: 'party' as const, page, battle };
    };
    expect(mergeBattles([two('Cheren', ['pawniard', 'lillipup']), two('Unova Route 9', ['lillipup', 'pawniard'])], () => false)).toHaveLength(1);
  });

  test('folds a table that states the difficulty alone into the teams that state the starter too', () => {
    const noted = (caption?: string) => {
      const result = at({ ...zeke, kind: 'party', ...(caption && { caption }) });
      if (!('battle' in result)) throw new Error(result.reason);
      return { kind: 'party' as const, page: 'Zeke', battle: result.battle, ...(caption && { group: 'Zeke' }) };
    };
    const merged = mergeBattles([noted(), noted('Tepig')], () => false);
    expect(merged.map(b => b.trainers[0]!.teams.length)).toEqual([3]);
  });

  test('takes a table without a place as the one battle it repeats', () => {
    const placed = found('Cheren', '100', ['Bite']);
    const elsewhere = found('Leaders', '100', ['Bite', 'Leer']);
    delete elsewhere.battle.location;
    const [battle, ...rest] = mergeBattles([placed, elsewhere], key => key === 'unova-route-9|Cheren|moves');
    expect(rest).toEqual([]);
    expect(battle!.trainers[0]!.teams[0]!.members[0]!.moves as string[] | undefined).toEqual(['bite']);
  });

  test('keeps the values of the page named for the person where its table has no place', () => {
    const located = found('Unova Route 9', '100', ['Bite']);
    const own = found('Cheren', '200', ['Bite']);
    delete own.battle.location;
    const [battle, ...rest] = mergeBattles([located, own], () => true);
    expect(rest).toEqual([]);
    expect([battle!.location as string | undefined, battle!.trainers[0]!.teams[0]!.prize?.amount]).toEqual(['unova-route-9', 200]);
  });

  test('takes a moveset in another order as the same', () => {
    expect(mergeBattles([found('Cheren', '100', ['Bite', 'Leer']), found('Cheren', '100', ['Leer', 'Bite'])], () => false)).toHaveLength(1);
  });
});

describe('the trainer files', () => {
  test('are written per version group, and every block that is no battle is listed', () => {
    const { files, classes, ids, leftovers } = buildTrainers({
      pages: [{ title: 'Unova Route 9', blocks: [zeke, { ...zeke, game: undefined }], skipped: { 'team without Pokémon': 2 } }],
      context, ids: {}, recorded: () => false, isShadow: () => true, pret: noPret, za: noZa, towers: noTowers, versionGroup: () => 'black-2-white-2',
    });
    expect(files.map(([path]) => path)).toEqual(['trainers/black-2-white-2/index.json', 'trainers/black-2-white-2/1.json', 'trainers/classes.json']);
    expect(classes).toEqual({ biker: 'Biker' });
    expect(Object.keys(ids)).toEqual(['unova-route-9-biker-zeke']);
    expect(leftovers).toEqual([{ page: 'Unova Route 9', reason: 'team without Pokémon', count: 2 }, { page: 'Unova Route 9', reason: 'no game stated', count: 1 }]);
  });
});

describe('rematches with a table of their own', () => {
  const lass = (level: number, block: Partial<TrainerBlock> = {}, row: Partial<TrainerBlock['trainers'][number]> = {}) => {
    const result = at({ kind: 'row', headings: ['Trainers'], game: 'B2W2', trainers: [{ class: 'Lass', name: 'Haley', prize: [], mons: [{ dex: '624', level: [{ v: `${level}` }] }], ...row }], ...block });
    if (!('battle' in result)) throw new Error(result.reason);
    return { kind: block.kind ?? 'row' as const, page: 'Unova Route 9', battle: result.battle, under: result.under };
  };
  const teams = (battles: ReturnType<typeof mergeBattles>) => battles.map(b => b.trainers[0]!.teams.map(t => [t.when, t.members[0]!.level]));

  test('are teams of the battle they repeat', () => {
    const merged = mergeBattles([lass(6), lass(26, {}, { notes: ['First rematch'] }), lass(29, {}, { notes: ['Second and third rematch'] }), lass(34, {}, { notes: ['Fourth rematch onwards'] })], () => false);
    expect(teams(merged)).toEqual([[[undefined, 6], [{ rematch: 1 }, 26], [{ rematch: 2 }, 29], [{ rematch: 3 }, 29], [{ rematch: 4, onwards: true }, 34]]]);
  });

  test('take their condition from a divider or a heading that states it', () => {
    expect(teams(mergeBattles([lass(6), lass(26, { rematch: true })], () => false))).toEqual([[[undefined, 6], [{ rematch: 1, onwards: true }, 26]]]);
    const party = (level: number, heading: string) => lass(level, { kind: 'party', headings: ['Pokémon', heading] });
    expect(teams(mergeBattles([party(12, 'Gym battle'), party(14, 'Challenge Mode')], () => false))).toEqual([[[undefined, 12], [{ difficulty: 'challenge' }, 14]]]);
  });

  test('stay apart where a heading only numbers the fights of a story, or the class is another', () => {
    const party = (level: number, heading: string) => lass(level, { kind: 'party', headings: ['Pokémon', heading] });
    expect(mergeBattles([party(12, 'First battle'), party(14, 'Second battle')], () => false)).toHaveLength(2);
    expect(mergeBattles([lass(6), lass(26, { rematch: true }, { class: 'Lady' })], () => false)).toHaveLength(2);
  });

  test('name their games where the first fight is in more', () => {
    const [battle, ...rest] = mergeBattles([lass(6), lass(26, { rematch: true }, { notes: ['B2'] })], () => false);
    expect(rest).toEqual([]);
    expect(battle!.trainers[0]!.teams.map(t => t.games as string[] | undefined)).toEqual([undefined, ['black-2']]);
  });
});

describe('the values of a row', () => {
  const only = (row: Partial<TrainerBlock['trainers'][number]>, headings = ['Trainers']) => {
    const result = at({ ...zeke, headings, trainers: [{ ...zeke.trainers[0]!, prize: [], ...row }] });
    if (!('battle' in result)) throw new Error(result.reason);
    return result.battle;
  };

  test('a prize has the unit its cell states, without the items after it', () => {
    const prize = (v: string) => only({ prize: [{ v }] }).trainers[0]!.teams[0]!.prize;
    expect([prize('260 2 Great Balls'), prize('1Battle Point'), prize('80 Poké Coupons'), prize('none'), prize('100-1200'), prize('NA')]).toEqual([
      { amount: 260, currency: 'pokedollar' }, { amount: 1, currency: 'battle-point' }, { amount: 80, currency: 'poke-coupon' }, { amount: 0 }, undefined, undefined,
    ]);
  });

  test('two prizes that differ are kept whole', () => {
    const found = (page: string, v: string) => ({ kind: 'party' as const, page, battle: only({ prize: [{ v }] }) });
    const [merged] = mergeBattles([found('Zeke', 'None'), found('Unova Route 9', '500')], key => key === 'unova-route-9|Zeke|prize');
    expect(merged!.trainers[0]!.teams[0]!.prize).toEqual({ amount: 0 });
  });

  test('a mark on the name narrows the games, and a partner heading gives the role', () => {
    expect(only({ notes: ['W2'] }).games as string[]).toEqual(['white-2']);
    expect(only({ prize: [{ v: '100' }] }, ['Pokémon', 'First Multi Battle partner']).trainers[0]).toMatchObject({ role: 'partner' });
    expect(only({}, ['Third battle and Multi Battle partner']).trainers[0]!.role).toBeUndefined();
  });
});

test('two teams that hold for one rematch fail the build', () => {
  const row = (note: string, level: string): TrainerBlock => ({ ...zeke, trainers: [{ ...zeke.trainers[0]!, prize: [], notes: [note], mons: [{ dex: '624', level: [{ v: level }] }] }] });
  const build = (...blocks: TrainerBlock[]) => () => buildTrainers({
    pages: [{ title: 'Unova Route 9', blocks: [{ ...zeke, trainers: [{ ...zeke.trainers[0]!, prize: [], mons: [{ dex: '624', level: [{ v: '20' }] }] }] }, ...blocks], skipped: {} }],
    context, ids: {}, recorded: () => false, isShadow: () => true, pret: noPret, za: noZa, towers: noTowers, versionGroup: () => 'black-2-white-2',
  });
  expect(build(row('Second rematch onwards', '30'), row('Third rematch', '40'))).toThrow('teams that no condition tells apart');
  expect(build(row('Second rematch', '30'), row('Third rematch onwards', '40'))).not.toThrow();
});

test('a battle the ID table lacks and a Shadow Pokémon without a record are reported', () => {
  const page = { title: 'Unova Route 9', blocks: [{ ...zeke, trainers: [{ ...zeke.trainers[0]!, mons: [{ dex: '624', shadow: true as const }] }] }], skipped: {} };
  const input = { pages: [page], context, recorded: () => false, isShadow: () => false, pret: noPret, za: noZa, towers: noTowers, versionGroup: () => 'black-2-white-2' };
  const first = buildTrainers({ ...input, ids: {} });
  expect(first.unnumbered).toHaveLength(1);
  expect(first.leftovers).toEqual([{ page: 'Unova Route 9', reason: 'Shadow Pokémon without a record: pawniard', count: 1 }]);
  expect(buildTrainers({ ...input, ids: first.ids }).unnumbered).toEqual([]);
});

describe('a fixed facility list', () => {
  const hill: TrainerBlock = {
    kind: 'row', headings: ['Japanese versions', 'Replacement Trainers'], game: 'E', floor: 3,
    trainers: [{ class: 'School Kid', name: 'Meiko', prize: [], mons: [{ dex: '624' }] }],
  };
  const read = (block: TrainerBlock, over: Partial<TrainerContext> = {}) => {
    const result = blockToBattle(block, 'Trainer Hill', { ...context, facility: () => 'trainer-hill', ...over });
    if (!('battle' in result)) throw new Error(result.reason);
    return result.battle;
  };

  test('is a trainer battle of its edition, with the e-Reader cards a replacement needs', () => {
    const battle = read(hill);
    expect(battle).toMatchObject({ facility: 'trainer-hill', edition: 'japan', condition: { eReaderCards: 5 } });
    expect(battle.trainers[0]!.teams[0]!.when).toEqual({ floors: { min: 3, max: 3 } });
  });

  test("an e-Reader card's list is not the list the facility holds", () => {
    const editions = { pages: { 'Cooltrainer Akiomi (Battle e)': 'japan' as const }, tournaments: {} };
    const card = blockToBattle(hill, 'Cooltrainer Akiomi (Battle e)', { ...context, editions, facility: () => 'trainer-hill' });
    expect(card).toHaveProperty('battle');
    expect(card).not.toHaveProperty('battle.facility');
    expect(card).toHaveProperty('battle.condition', { eReader: true });
    expect(blockToBattle(hill, 'Cooltrainer Akiomi (Battle e)', { ...context, editions, facility: () => 'trainer-tower' })).toHaveProperty('battle.facility', 'trainer-tower');
  });

  test('a list one of a tournament opponent draws from states how many are brought and who leads', () => {
    const block: TrainerBlock = {
      kind: 'party', headings: ['Driftveil Tournament'], location: 'Pokémon World Tournament', game: 'B2W2', picks: { single: 3, double: 4 }, leads: 'Pawniard',
      trainers: [{ class: 'Leader', name: 'Cheren', prize: [], mons: [{ dex: '624' }] }],
    };
    const battle = read(block, { editions: { pages: {}, tournaments: { driftveil: 'every' } }, notes: { notes: {}, ignored: [], unstated: [], headings: {}, tournaments: { 'Driftveil Tournament': ['driftveil'] } } });
    expect(battle.trainers[0]!.teams[0]).toMatchObject({ when: { tournament: 'driftveil' }, picks: { single: 3, double: 4 }, leads: 'pawniard' });
  });
});
