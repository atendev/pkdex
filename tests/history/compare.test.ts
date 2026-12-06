import { describe, expect, test } from 'bun:test';
import table from '../../tables/simulator-devices.json';
import { resolveHistory, type HistoryInput } from '../../scripts/history/compare';
import { DeviceTableSchema, SimulatorDevices } from '../../scripts/history/devices';
import targetTable from '../../tables/pokeapi-move-targets.json';
import { MoveTargets, TargetTableSchema } from '../../scripts/history/targets';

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
