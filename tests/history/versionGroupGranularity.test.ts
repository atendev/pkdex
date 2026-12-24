import { describe, expect, test } from 'bun:test';
import { GranularityRecord } from '../../scripts/history/granularity';
import { PKMN_MODS } from '../../scripts/history/mods';
import { buildGranularity, type GranularityInput } from '../../scripts/history/versionGroupGranularity';
import { PRESENCE_KINDS } from '../../scripts/schema/world';

const noZa = { formes: new Set<string>(), moves: new Set<string>() } as unknown as GranularityInput['za'];
const sourced = Object.fromEntries(PRESENCE_KINDS.map(k => [k, 'sourced'])) as GranularityInput['coverage'][string];
const nothing = Object.fromEntries(PRESENCE_KINDS.map(k => [k, 'not-in-sources'])) as GranularityInput['coverage'][string];
const group = (id: string, generation: number, hiddenAbilities = 'present') => ({ id, generation, mechanics: { hiddenAbilities } });

const run = (groups: ReturnType<typeof group>[], over: Partial<GranularityInput> = {}): Record<string, string[]> => {
  const built = buildGranularity({
    versionGroups: Object.fromEntries(groups.map(g => [g.id, g])) as never,
    resolved: new GranularityRecord(),
    moveHistory: new GranularityRecord(),
    formes: {}, moves: {}, abilities: {}, items: {}, priceRows: [], za: noZa,
    coverage: Object.fromEntries(groups.map(g => [g.id, sourced])),
    abilitiesMechanic: {},
    debutGroups: [],
    citedExceptions: [],
    ...over,
  });
  return Object.fromEntries(Object.entries(built).map(([id, g]) => [id, Object.keys(g.granularity)]));
};

/** The first row of a mod table that has the key, as an entity of that Showdown ID. */
const withKey = (vg: string, table: 'Abilities' | 'Items', key: string) => {
  const [showdown] = Object.entries(PKMN_MODS[vg]!.data[table]!).find(([, row]) => key in row)!;
  return { x: { introducedIn: 1, sourceIds: { showdown, pokeapi: 'x' } } } as never;
};

describe('buildGranularity', () => {
  test('lists what the move overlays took from a group’s own source', () => {
    const moveHistory = new GranularityRecord();
    moveHistory.note('move.styles', 'legends-arceus');
    const out = run([group('legends-arceus', 8)], { moveHistory, coverage: { 'legends-arceus': nothing } });
    expect(out).toEqual({ 'legends-arceus': ['move.styles'] });
  });

  test('lists a resolved path as its history field, once, for its own group only', () => {
    const resolved = new GranularityRecord();
    resolved.note('forme.baseStats.hp', 'legends-arceus');
    resolved.note('forme.baseStats.atk', 'legends-arceus');
    resolved.note('move.power', 'emerald');
    expect(run([group('legends-arceus', 8), group('emerald', 3), group('yellow', 1)], { resolved, coverage: { 'legends-arceus': nothing } }))
      .toEqual({ 'legends-arceus': ['forme.baseStats'], emerald: ['move.power'], yellow: [] });
  });

  test('a mod key lists its field, only for a record that exists by the group\'s generation', () => {
    const abilities = withKey('champions', 'Abilities', 'shortDesc');
    expect(run([group('champions', 9)], { abilities }).champions).toContain('ability.shortEffect');
    const later = { x: { ...(abilities as any).x, introducedIn: 10 } } as never;
    expect(run([group('champions', 9)], { abilities: later }).champions).not.toContain('ability.shortEffect');
  });

  test('item.price needs a row of the group with a sell price for a shipped item', () => {
    const items = { potion: { introducedIn: 1, sourceIds: { pokeapi: 'potion' } } } as never;
    const row = (item: string, vg: string, sell_price: number | null) => ({ item: { name: item }, versiongroup: { name: vg }, sell_price }) as never;
    const priceRows = [row('potion', 'red-blue', 150), row('potion', 'yellow', null), row('ghost-item', 'gold-silver', 10)];
    expect(run([group('red-blue', 1), group('yellow', 1), group('gold-silver', 2)], { items, priceRows }))
      .toEqual({ 'red-blue': ['item.price'], yellow: [], 'gold-silver': [] });
  });

  test('presence kinds come from the group\'s own sources and from cited exceptions', () => {
    expect(run([group('colosseum', 3), group('emerald', 3)])).toEqual({ colosseum: ['presence.moves'], emerald: [] });
    expect(run([group('emerald', 3)], { citedExceptions: [{ kind: 'items', group: 'emerald' }] })).toEqual({ emerald: ['presence.items'] });
  });

  test('a kind that is not in the sources is left out', () => {
    const coverage = { colosseum: { ...sourced, moves: 'not-in-sources' } as never };
    expect(run([group('colosseum', 3)], { coverage })).toEqual({ colosseum: [] });
  });

  test('a DLC group takes the presence sources of its base game', () => {
    const za = { formes: new Set(['a']), moves: new Set(['b']) } as never;
    expect(run([group('mega-dimension', 9), group('the-teal-mask', 9)], { za }))
      .toEqual({ 'mega-dimension': ['presence.formes', 'presence.moves'], 'the-teal-mask': [] });
  });
});

test('a derived-absent forme gives its group version-group formes presence with no entries', () => {
  const built = run([group('diamond-pearl', 4), group('platinum', 4)], { debutGroups: ['diamond-pearl'] });
  expect(built['diamond-pearl']).toContain('presence.formes');
});
