import { describe, expect, test } from 'bun:test';
import table from '../../tables/simulator-devices.json';
import { resolveHistory, type HistoryInput } from '../../scripts/history/compare';
import { checkConflicts, pokeapiOverrides } from '../../scripts/history/conflicts';
import { DeviceTableSchema, SimulatorDevices } from '../../scripts/history/devices';
import targetTable from '../../tables/pokeapi-move-targets.json';
import { historyGroups } from '../../scripts/history/pokeapiRows';
import { MoveTargets, TargetTableSchema } from '../../scripts/history/targets';
import { checkStaleExceptions } from '../../scripts/checks/stale';
import { ExceptionSet } from '../../scripts/pipeline/exceptions';

const group = (name: string, generation: number, order: number) => ({ versiongroup: { name, order, generation: { id: generation } } });
const record = (id: string, introducedIn: number, pokeapi = id) => ({ id, introducedIn, sourceIds: { showdown: id.replaceAll('-', ''), pokeapi } });
const move = (name: string, power: number | null, accuracy: number | null, type: string, category = 'physical', target = 'selected-pokemon') =>
  ({ name, priority: 0, power, pp: 20, accuracy, type: { name: type }, movedamageclass: { name: category }, movetarget: { name: target } });
const targets = () => new MoveTargets(TargetTableSchema.parse(targetTable).entries);

const input: HistoryInput = {
  games: [
    group('yellow', 1, 2), group('firered-leafgreen', 3, 7), group('heartgold-soulsilver', 4, 10),
    group('sword-shield', 8, 20), group('scarlet-violet', 9, 25),
  ] as never,
  moves: {
    counter: record('counter', 1),
    'swords-dance': record('swords-dance', 1),
    'max-flare': record('max-flare', 8),
    crunch: record('crunch', 2),
  },
  formes: { absol: record('absol', 3) },
  species: { absol: { ...record('absol', 3), eggGroups: ['ground'] } },
  types: { fire: record('fire', 1), water: record('water', 1), unknown: record('unknown', 2) },
  abilities: { pressure: record('pressure', 3), justified: record('justified', 5) },
  pokeapi: {
    pokemon: [{ name: 'absol', pokemonstats: [] }],
    moveValues: [move('counter', null, 100, 'fighting'), move('swords-dance', 0, 0, 'normal', 'special', 'user'), move('max-flare', 10, null, 'fire'), move('crunch', 80, 100, 'dark')] as never,
    moveChanges: [],
    pokemonTraits: [{
      name: 'absol',
      pokemontypes: [{ slot: 1, type: { name: 'dark' } }],
      pokemonabilities: [
        { slot: 1, is_hidden: false, ability: { name: 'pressure' } },
        { slot: 2, is_hidden: false, ability: { name: 'pressure' } },
      ],
    }] as never,
    statPast: [],
    typePast: [],
    abilityPast: [],
    efficacy: [],
    efficacyPast: [],
  },
  za: { baseStats: new Map() } as never,
  devices: new SimulatorDevices(DeviceTableSchema.parse(table).entries),
  targets: targets(),
};

const { values, comparisons } = resolveHistory(input);
const compared = (id: string) => comparisons.filter(c => c.id === id).map(c => `${c.fieldPath}:${c.versionGroup}`);

describe('history resolution', () => {
  test('ships no number for the power the simulator holds as 1', () => {
    expect(values.move!.counter!.yellow!.power).toBeNull();
  });

  test('reads PokeAPI power 0 and accuracy 0 as no number', () => {
    expect(compared('swords-dance').filter(c => /^(power|accuracy):/.test(c))).toEqual([]);
  });

  test('leaves the PokeAPI placeholder power of a Max move out', () => {
    expect(values.move!['max-flare']!['sword-shield']!.power).toBeNull();
    expect(compared('max-flare').filter(c => c.startsWith('power:'))).toEqual([]);
  });

  test('compares category and target at scarlet-violet only', () => {
    expect(compared('swords-dance').filter(c => /^(category|target):/.test(c))).toEqual(['category:scarlet-violet']);
    expect(compared('counter').filter(c => c.startsWith('target:'))).toEqual(['target:scarlet-violet']);
  });

  test('keeps the type-derived category before generation 4', () => {
    expect(values.move!.crunch!['firered-leafgreen']!.category).toBe('special');
    expect(values.move!.crunch!['scarlet-violet']!.category).toBe('physical');
  });

  test('drops a later ability from an older slot and still compares the slot', () => {
    const held = values.forme!.absol!['firered-leafgreen']!;
    expect(held['abilities.0']).toBe('pressure');
    expect(held['abilities.1']).toBeNull();
    expect('abilities.H' in held).toBe(false);
    expect(compared('absol')).toContain('abilities.1:firered-leafgreen');
  });

  test('resolves egg groups per group from generation 2', () => {
    expect(values.species!.absol!['firered-leafgreen']!.eggGroups).toEqual(['field']);
    expect(values.species!.absol!.yellow).toBeUndefined();
  });

  test('gives the ??? type a neutral chart in the generations that have it', () => {
    expect(values.type!.unknown!['heartgold-soulsilver']).toEqual({ 'damageTaken.fire': 1, 'damageTaken.water': 1 });
    expect(values.type!.unknown!['scarlet-violet']).toBeUndefined();
  });
});

describe('resolveHistory with a PokeAPI change row', () => {
  const changed = resolveHistory({
    ...input,
    games: [group('emerald', 3, 6), group('firered-leafgreen', 3, 7), group('heartgold-soulsilver', 4, 10), group('scarlet-violet', 9, 25)] as never,
    pokeapi: { ...input.pokeapi, moveChanges: [{ move: { name: 'counter' }, versiongroup: { name: 'firered-leafgreen' }, power: null, pp: 15, accuracy: null, type: null }] as never },
  });

  test('applies the difference from the reference group to the group that differs only', () => {
    const counter = changed.values.move!.counter!;
    expect(counter.emerald!.pp).toBe(15);
    expect(counter['firered-leafgreen']!.pp).toBe(counter['heartgold-soulsilver']!.pp);
    expect(changed.granularity.of('move.pp', 'emerald')).toBe('version-group');
    expect(changed.granularity.of('move.pp', 'firered-leafgreen')).toBe('generation');
    expect(changed.granularity.of('forme.pp', 'emerald')).toBe('generation');
  });
});

describe('a conflict entry that names PokeAPI the winner', () => {
  const games = [
    group('ruby-sapphire', 3, 5), group('emerald', 3, 6), group('firered-leafgreen', 3, 7),
    group('scarlet-violet', 9, 25), group('the-teal-mask', 9, 26), group('the-indigo-disk', 9, 27),
  ] as never;
  const reason = 'PokeAPI wins with x; @pkmn gives y. PKHeX 9b5f0cb6 check.';
  const entries = [
    { key: 'move:nature-power:accuracy:firered-leafgreen', reason, added: '2026-12-05', winner: 'pokeapi' as const },
    { key: 'species:toedscool:eggGroups:scarlet-violet', reason, added: '2026-12-05', winner: 'pokeapi' as const },
  ];
  const build = (eggGroups: string[], set = new ExceptionSet('history-conflicts', entries)) => {
    const source: HistoryInput = {
      ...input,
      games,
      moves: { 'nature-power': record('nature-power', 3) },
      formes: {},
      species: { toedscool: { ...record('toedscool', 9), eggGroups } },
      pokeapi: { ...input.pokeapi, moveValues: [move('nature-power', null, null, 'normal', 'status', 'selected-pokemon')] as never },
    };
    const result = resolveHistory({ ...source, overrides: pokeapiOverrides(set, historyGroups(games)) });
    return { ...result, findings: [...checkConflicts(result.comparisons, set), ...checkStaleExceptions([set], new Map([['history', {}]]))] };
  };
  const plain = resolveHistory({ ...input, games, moves: { 'nature-power': record('nature-power', 3) }, formes: {}, species: { toedscool: { ...record('toedscool', 9), eggGroups: ['grass'] } }, pokeapi: { ...input.pokeapi, moveValues: [move('nature-power', null, null, 'normal', 'status')] as never } });

  test('ships PokeAPI accuracy in every group of the generation, Ruby-Sapphire and Emerald included', () => {
    const { values, findings } = build(['grass']);
    expect(plain.values.move!['nature-power']!.emerald!.accuracy).toBe(95);
    for (const vg of ['ruby-sapphire', 'emerald', 'firered-leafgreen']) expect(values.move!['nature-power']![vg]!.accuracy).toBe('always');
    expect(findings).toEqual([]);
  });

  test('ships PokeAPI egg groups in The Teal Mask and The Indigo Disk', () => {
    const { values } = build(['grass']);
    expect(plain.values.species!.toedscool!['the-teal-mask']!.eggGroups).toEqual(['field']);
    for (const vg of ['scarlet-violet', 'the-teal-mask', 'the-indigo-disk']) expect(values.species!.toedscool![vg]!.eggGroups).toEqual(['grass']);
  });

  test('fails as stale when keyed to a group that is not the reference group', () => {
    const offReference = new ExceptionSet('history-conflicts', [{ ...entries[1]!, key: 'species:toedscool:eggGroups:the-teal-mask' }]);
    const { findings } = build(['grass'], offReference);
    expect(findings.map(f => f.check)).toContain('history:conflict-stale');
  });

  // `@pkmn` gives Field for Toedscool in this fixture's Dex. With eggGroups ['field'] PokeAPI agrees at scarlet-violet, so no comparison excuses the entry.
  test('fails as stale once PokeAPI and @pkmn agree at the reference group', () => {
    const { findings } = build(['field']);
    expect(findings.map(f => `${f.check} ${f.message.slice(0, 40)}`)).toEqual([expect.stringContaining('history:conflict-stale')]);
  });
});

describe("a game's table fields", () => {
  const row = { catchRate: 30, baseFriendship: 35, growthRate: 'medium', hatchCycles: 25, genderRatio: { female: 4 }, height: 1.2, weight: 47, baseExperience: 163, evYield: {}, abilityNumbers: [46, 105, 0] };
  const groups = [group('colosseum', 3, 12), group('xd', 3, 13), group('yellow', 1, 3), group('crystal', 2, 5), group('emerald', 3, 6), group('legends-arceus', 8, 24)] as never;
  const resolve = (row: object) => resolveHistory({
    ...input,
    games: groups,
    moves: {},
    pkhex: { abilities: { numbers: {} }, forme: (_: string, id: string) => (id === 'colosseum' || id === 'xd' ? undefined : row), speciesRow: (_: unknown, id: string) => (id === 'colosseum' || id === 'xd' ? undefined : row) } as never,
    xd: { abilities: { numbers: {} }, forme: () => row, speciesRow: () => row, move: () => undefined } as never,
    species: { absol: { ...record('absol', 3), num: 359, eggGroups: ['ground'] } },
    almars: { colosseumSpecies: () => ({ baseExp: 1, catchRate: 2, baseHappiness: 3 }) } as never,
    pret: { baseFriendship: group => (group === 'crystal' ? 70 : undefined) },
    mechanics: { 'legends-arceus': { abilities: 'absent' }, xd: { abilities: 'present' } },
  }).granularity;
  const granularity = resolve(row);
  const of = (field: string, id: string) => granularity.of(field, id);

  test('are named for the group whose table has them', () => {
    for (const field of ['species.catchRate', 'species.baseFriendship', 'species.growthRate', 'species.genderRatio', 'forme.baseExperience']) {
      expect(of(field, 'legends-arceus'), field).toBe('version-group');
      expect(of(field, 'xd'), field).toBe('version-group');
    }
    expect(of('forme.abilities', 'xd')).toBe('version-group');
  });

  test('leave out what the group does not ship from the table', () => {
    expect(of('forme.abilities', 'legends-arceus')).toBe('generation');
    expect(of('forme.evYield', 'legends-arceus')).toBe('generation');
  });

  test('cover the main games, those before egg groups included', () => {
    for (const id of ['yellow', 'crystal', 'emerald']) expect(of('species.catchRate', id), id).toBe('version-group');
    expect(of('forme.baseExperience', 'emerald')).toBe('version-group');
  });

  test("count pret's friendship constant as the group's own", () => {
    const own = resolve({ ...row, baseFriendship: undefined });
    expect(own.of('species.baseFriendship', 'crystal')).toBe('version-group');
    expect(own.of('species.baseFriendship', 'yellow')).toBe('generation');
  });

  test("come from Almar's list in Colosseum", () => {
    for (const field of ['species.catchRate', 'species.baseFriendship', 'forme.baseExperience']) expect(of(field, 'colosseum'), field).toBe('version-group');
    expect(of('species.growthRate', 'colosseum')).toBe('generation');
  });
});
