import { describe, expect, test } from 'bun:test';
import { joinPret, type PretJoinInput } from '../../scripts/build/trainerValues';
import { joinZa, type ZaTrainerInput } from '../../scripts/build/zaTrainers';
import type { UnnumberedBattle } from '../../scripts/build/trainers';
import { decodeGen3 } from '../../scripts/history/pretTrainersSource';
import { extractZaTrainers, ZA_TRAINER_FILES } from '../../scripts/history/zaTrainersSource';
import type { TrainerBattle, TrainerTeam } from '../../src/records';

const trainers = `
    [TRAINER_ROXANNE_1] =
    {
        .trainerClass = TRAINER_CLASS_LEADER,
        .items = {ITEM_POTION, ITEM_POTION, ITEM_NONE, ITEM_NONE},
        .doubleBattle = FALSE,
        .aiFlags = AI_SCRIPT_CHECK_BAD_MOVE | AI_SCRIPT_TRY_TO_FAINT,
        .party = ITEM_DEFAULT_MOVES(sParty_Roxanne1),
    },

    [TRAINER_ROXANNE_2] =
    {
        .trainerClass = TRAINER_CLASS_LEADER,
        .items = {ITEM_FULL_RESTORE, ITEM_FULL_RESTORE, ITEM_FULL_RESTORE, ITEM_NONE},
        .doubleBattle = TRUE,
        .aiFlags = AI_SCRIPT_CHECK_BAD_MOVE,
        .party = NO_ITEM_DEFAULT_MOVES(sParty_Roxanne2),
    },
`;
const parties = `
static const struct TrainerMonItemCustomMoves sParty_Roxanne1[] = {
    {
    .iv = 100,
    .lvl = 15,
    .species = SPECIES_NOSEPASS,
    .heldItem = ITEM_ORAN_BERRY,
    .moves = {MOVE_BLOCK, MOVE_TACKLE, MOVE_NONE, MOVE_NONE}
    }
};
static const struct TrainerMonNoItemDefaultMoves sParty_Roxanne2[] = {
    {
    .iv = 255,
    .lvl = 32,
    .species = SPECIES_NOSEPASS
    }
};
`;

const input: PretJoinInput = {
  data: { pokeemerald: { filesSha256: '', trainers: decodeGen3(trainers, parties) } } as never,
  table: { classes: { pokeemerald: { LEADER: ['leader'] } }, moves: {}, items: {}, species: {} },
  numberOf: () => 299,
  species: { nosepass: { num: 299 } },
  moves: new Set(['block', 'tackle']),
  items: new Set(['potion', 'full-restore', 'oran-berry']),
  recorded: () => false,
};
const roxanne = (level: number, extra: object = {}): TrainerTeam => ({ members: [{ forme: 'nosepass' as never, level }], ...extra });
const battle: UnnumberedBattle = {
  games: ['emerald'] as never,
  trainers: [{ class: 'leader', name: 'Roxanne', teams: [roxanne(15), roxanne(32, { when: { rematch: 1 } })] }],
};

describe('pret values', () => {
  test('reads a move list without braces', () => {
    const party = 'static const struct TrainerMonNoItemCustomMoves sParty_Roxanne2[] = {\n    {\n    .iv = 0,\n    .level = 24,\n    .species = SPECIES_SANDSLASH,\n        .moves = MOVE_DIG, MOVE_SLASH, MOVE_NONE, MOVE_NONE\n    }\n};';
    const [first] = decodeGen3('\n    [TRAINER_A] = { .trainerClass = TRAINER_CLASS_LEADER, .party = X(sParty_Roxanne2) },', party);
    expect(first!.party[0]!.moves).toEqual(['DIG', 'SLASH']);
  });

  test('gives Roxanne in Emerald her Potions first and three Full Restores on the rematch', () => {
    const { battles, unjoined } = joinPret([battle], input);
    const [first, rematch] = battles[0]!.trainers[0]!.teams;
    expect(first!.items).toEqual(['potion', 'potion'] as never);
    expect(first!.battleType).toBe('single');
    expect(first!.members[0]).toMatchObject({ heldItem: 'oran-berry', moves: ['block', 'tackle'], ivs: { hp: 12, spe: 12 } });
    expect(rematch!.items).toEqual(['full-restore', 'full-restore', 'full-restore'] as never);
    expect(rematch!.battleType).toBe('double');
    expect(rematch!.members[0]).toMatchObject({ defaultMoves: true, ivs: { atk: 31 } });
    expect(unjoined).toEqual([]);
  });

  test('reports a row that joins nothing, and ships none of it', () => {
    const { battles, unjoined } = joinPret([{ ...battle, trainers: [{ class: 'youngster', teams: [roxanne(15)] }] }], input);
    expect(battles[0]!.trainers[0]!.teams[0]!.items).toBeUndefined();
    expect(unjoined.map(row => row.reason)).toEqual(['joins nothing', 'joins nothing']);
  });

  test('reports a row that joins two battles, and ships none of it', () => {
    const one = { ...battle, trainers: [{ class: 'leader', teams: [roxanne(15)] }] };
    const { battles, unjoined } = joinPret([one, structuredClone(one)], input);
    expect(battles.map(b => b.trainers[0]!.teams[0]!.items)).toEqual([undefined, undefined]);
    expect(unjoined.find(row => row.id === 'ROXANNE_1')!.reason).toBe('joins two things');
  });
});

const zaMon = (DevId: number, Level: number) => ({
  DevId, FormId: 0, Sex: 0, Item: 0, Level, Waza1: { WazaId: 33, IsPlusWaza: true }, Waza2: { WazaId: 0 }, Waza3: { WazaId: 0 }, Waza4: { WazaId: 0 },
  EffortValue: { HP: 252, ATK: 0, DEF: 0, SPA: 0, SPD: 0, SPE: 0 }, IsOybn: false,
});
const zaRow = (TrId: string, DevId: number, Level: number) => ({
  TrId, TrType: 1, ZARank: 3, MoneyRate: 0, MegEvolution: false, AiBasic: true,
  Poke1: zaMon(DevId, Level), ...Object.fromEntries([2, 3, 4, 5, 6].map(i => [`Poke${i}`, { DevId: 0 }])),
});

describe('Z-A trainers', () => {
  const data = extractZaTrainers({
    [ZA_TRAINER_FILES[0]]: JSON.stringify({ Table: [zaRow('00_test_data', 1, 5), zaRow('dim_rank_01_01', 1, 50), zaRow('dim_rank_01_02', 1, 50), zaRow('Ev_d01', 1, 7)] }),
    [ZA_TRAINER_FILES[1]]: JSON.stringify({ Table: [{ Info: { SpeciesInternal: 1, Form: 0, SpeciesNational: 1 } }] }),
  }, 'commit');
  const za: ZaTrainerInput = { data, forme: () => 'bulbasaur', move: () => 'tackle', item: () => 'potion', suffixes: { '02': { starter: 'tepig' } }, partner: 'multi' };

  test('does not read the test row', () => {
    expect(data.rows.map(row => row.id)).toEqual(['dim_rank_01_01', 'dim_rank_01_02', 'Ev_d01']);
  });

  test('joins rows to a named team, and ships the rest as battles of their own', () => {
    const named: TrainerBattle = { id: 'lumiose-city-hex-maniac', games: ['legends-za'] as never, trainers: [{ class: 'hex-maniac', teams: [{ members: [{ forme: 'bulbasaur' as never, level: 7 }] }] }] };
    const { battles, unnamed } = joinZa([named], za);
    expect(battles[0]!.trainers[0]!.teams[0]).toMatchObject({ sourceIds: ['Ev_d01'], royaleRank: 3, aiFlags: ['basic'] });
    expect(battles[0]!.trainers[0]!.teams[0]!.members[0]).toMatchObject({ moves: ['tackle'], plusMoves: ['tackle'], evs: { hp: 252 } });
    expect(battles[1]).toMatchObject({ id: 'no-place-hex-maniac-dim-rank-01-01', games: ['mega-dimension'], trainers: [{ teams: [{ sourceIds: ['dim_rank_01_01', 'dim_rank_01_02'], pools: ['dim-rank-01'] }] }] });
    expect(unnamed).toEqual(['dim_rank_01_01', 'dim_rank_01_02']);
    expect(joinZa([named], za).unproven).toEqual(['02', 'multi']);
  });

  test('marks a partner by the ID segment only where a joined partner bears it out', () => {
    const row = data.rows[0]!;
    const input = (ids: string[]) => ({ ...za, data: { ...data, rows: ids.map((id, i) => ({ ...row, id, party: row.party.map(p => ({ ...p, level: p.level + i })) })) } });
    const rows = input(['Ev_a_multi', 'Ev_b_multi_hono']);
    const partner: TrainerBattle = { id: 'lumiose-city-lida', games: ['legends-za'] as never, trainers: [{ name: 'Lida', role: 'partner', teams: [{ members: [{ forme: 'bulbasaur' as never, level: row.party[0]!.level }] }] }] };
    expect(joinZa([partner], rows).battles[1]!.trainers[0]!.role).toBe('partner');
    const unproven = joinZa([], rows);
    expect(unproven.battles[0]!.trainers[0]!.role).toBeUndefined();
    expect(unproven.unproven).toContain('multi');
  });
});
