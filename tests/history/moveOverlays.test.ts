import { buildMoves, settled, type MoveBuild, type PlainValues } from './fixture';
import { GranularityRecord } from '../../scripts/history/granularity';
import { describe, expect, test } from 'bun:test';
import { marker } from '../../scripts/history/markers';
import { type MoveHistoryInput } from '../../scripts/history/moveOverlays';
import { pkmnMoveEffects } from '../../scripts/history/settleMoves';

const move = (id: string, extra: Record<string, unknown> = {}) =>
  ({ id, type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, priority: 0, target: 'normal', flags: ['contact'], ...extra }) as never;

const values = { type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, priority: 0, target: 'normal' };

const build = (over: Partial<Omit<MoveBuild, 'resolved'>> & { resolved?: PlainValues } & { moves: MoveBuild['moves'] }) =>
  buildMoves({ groups: ['red-blue'], rosters: {}, effects: () => ({ flags: ['contact'] }), redacted: () => false, ...over, resolved: over.resolved && settled(over.resolved) });

const historyOf = (out: ReturnType<typeof build>, id: string) => (out[id] as { history?: Record<string, Record<string, unknown>> }).history;

describe('buildMoveHistory', () => {
  test('writes only the fields that differ from the snapshot', () => {
    const out = build({ moves: { pound: move('pound') }, resolved: { pound: { 'red-blue': { ...values, pp: 30 } } } });
    expect(historyOf(out, 'pound')).toEqual({ 'red-blue': { pp: 30 } });
  });

  test('omits history when nothing differs', () => {
    const out = build({ moves: { pound: move('pound') }, resolved: { pound: { 'red-blue': values } } });
    expect(historyOf(out, 'pound')).toBeUndefined();
  });

  test('writes nothing for an absent move', () => {
    const out = build({ moves: { pound: move('pound') }, rosters: { 'red-blue': { moves: { present: [] } } }, resolved: { pound: { 'red-blue': { ...values, pp: 30 } } } });
    expect(historyOf(out, 'pound')).toBeUndefined();
  });

  test('marks an optional field the snapshot has and the group lacks', () => {
    const out = build({ moves: { pound: move('pound', { critRatio: 2 }) }, resolved: { pound: { 'red-blue': { ...values, power: null } } } });
    expect(historyOf(out, 'pound')).toEqual({ 'red-blue': { power: marker('none-in-this-game'), critRatio: marker('none-in-this-game') } });
  });

  test('marks side-game values no source supplies and keeps the rest', () => {
    const out = build({ moves: { pound: move('pound') }, groups: ['legends-arceus'], resolved: { pound: { 'legends-arceus': values } } });
    const overlay = historyOf(out, 'pound')!['legends-arceus']!;
    expect(Object.keys(overlay)).toEqual(['power', 'accuracy', 'pp', 'critRatio', 'styles', 'effect', 'shortEffect', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko', 'hpCut']);
    expect(overlay.pp).toEqual(marker('no-source'));
  });

  test('marks the HP cost in Z-A and in a group whose entry has none', () => {
    const cut = [{ target: 'user', fraction: [1, 4], of: 'max' }];
    const out = build({ moves: { struggle: move('struggle', { hpCut: cut }) }, groups: ['red-blue', 'legends-za'], resolved: { struggle: { 'red-blue': values, 'legends-za': values } } });
    expect(historyOf(out, 'struggle')!['red-blue']).toEqual({ hpCut: marker('none-in-this-game') });
    expect(historyOf(out, 'struggle')!['legends-za']!.hpCut).toEqual(marker('no-source'));
  });

  test('takes the Legends: Arceus HP cost from its own sources, and never from the main games', () => {
    const cut = (percent: number) => [{ target: 'user', fraction: percent === 25 ? [1, 4] : [4, 5], of: 'max' }];
    const serebii = { data: { arceus: { effects: [] } }, arceus: () => ({ power: 40, accuracy: 100 }), arceusCrit: () => undefined, styleRow: () => undefined, effectRow: () => undefined } as never;
    const run = (hpCost?: [number]) => build({
      moves: { pound: move('pound', { num: 1, hpCut: cut(25) }) }, groups: ['legends-arceus'], resolved: { pound: { 'legends-arceus': values } }, serebii,
      bulbapedia: { extracts: { 'legends-arceus-move-pages': [{ key: 'pound', revision: 1, ailments: [], stats: [], hpCost }] } } as never,
    });
    expect(historyOf(run(), 'pound')!['legends-arceus']!.hpCut).toEqual(marker('no-source'));
    expect(historyOf(run([25]), 'pound')!['legends-arceus']!.hpCut).toBeUndefined();
    expect(historyOf(run([80]), 'pound')!['legends-arceus']!.hpCut).toEqual(cut(80));
  });

  test('gives a move with no @pkmn entry its Legends: Arceus numbers, and a crit ratio only where its page names a stage', () => {
    const serebii = { data: { arceus: { effects: [] } }, arceus: () => ({ power: 65, accuracy: 90 }), arceusCrit: () => undefined, styleRow: () => undefined, effectRow: () => undefined } as never;
    const run = (page: Record<string, unknown>) => build({
      moves: { 'stone-axe': move('stone-axe', { num: 830 }) }, groups: ['legends-arceus'], effects: () => undefined, serebii, pkhex: { arceusPp: () => 15 } as never,
      bulbapedia: { extracts: { 'legends-arceus-move-pages': [{ key: 'stoneaxe', revision: 1, ailments: [], stats: [], ...page }] } } as never,
    });
    expect(historyOf(run({ critStage: [1, 1, 2] }), 'stone-axe')!['legends-arceus']).toMatchObject({ power: 65, accuracy: 90, pp: 15, critRatio: 2 });
    expect(historyOf(run({}), 'stone-axe')!['legends-arceus']!.critRatio).toEqual(marker('no-source'));
  });

  test('marks the effect texts of a move with no @pkmn entry in Legends: Arceus, and writes none for a redacted text', () => {
    const run = (redacted: MoveBuild['redacted']) => build({
      moves: { shelter: move('shelter', { num: 842, effect: 'Scarlet and Violet text.', shortEffect: 'Scarlet and Violet text.' }) },
      groups: ['legends-arceus'], effects: () => undefined, redacted,
      bulbapedia: { extracts: { 'legends-arceus-move-pages': [{ key: 'shelter', revision: 1, ailments: [], stats: [] }] } } as never,
    });
    expect(historyOf(run(() => false), 'shelter')!['legends-arceus']).toMatchObject({ effect: marker('no-source'), shortEffect: marker('no-source') });
    const overlay = historyOf(run((_, field) => field === 'effect'), 'shelter')!['legends-arceus']!;
    expect(overlay).not.toHaveProperty('effect');
    expect(overlay.shortEffect).toEqual(marker('no-source'));
  });

  test('gives a move with no @pkmn entry its Legends: Arceus styles', () => {
    const serebii = {
      data: { arceus: { effects: [] } }, arceus: () => ({ power: 65, accuracy: 90 }), arceusCrit: () => undefined, effectRow: () => undefined,
      styleRow: () => ({ power: { agile: 50, strong: 80, strongAccuracy: 100 }, speed: { standard: 0, agile: -5, strong: 5 } }),
    } as never;
    const out = build({
      moves: { 'stone-axe': move('stone-axe', { num: 830 }) }, groups: ['legends-arceus'], effects: () => undefined, serebii,
      bulbapedia: { extracts: {
        'legends-arceus-move-pages': [{ key: 'stoneaxe', revision: 1, ailments: [], stats: [] }],
        'legends-arceus-moves': [{ key: 'stoneaxe', power: [65, 50, 80], accuracy: [90, 100] }],
        'action-speed': [{ key: 'stoneaxe', user: [0, -5, 5], target: [0, 0] }],
      } } as never,
    });
    expect(historyOf(out, 'stone-axe')!['legends-arceus']!.styles).toEqual({
      agile: { power: 50 }, strong: { power: 80, accuracy: 100 }, actionTime: { user: { standard: 0, agile: -5, strong: 5 } },
    });
  });

  const sourced = (over: Parameters<typeof build>[0]) => {
    const granularity = new GranularityRecord();
    const fields: string[] = [];
    build({ ...over, granularity, onOwnValue: (field, group) => fields.push(`${group}:${field}`) });
    return [...(over.groups ?? []).flatMap(group => granularity.fieldsIn(group).map(key => `${group}:${key.slice('move.'.length)}`)), ...fields];
  };

  test('names the fields XD’s table gives a move, even where they match the snapshot', () => {
    const xd = { move: () => ({ type: 'normal', power: 40, accuracy: 100, pp: 35, priority: 0 }) } as never;
    expect(sourced({ moves: { pound: move('pound') }, groups: ['xd'], resolved: { pound: { xd: values } }, xd }))
      .toEqual(['xd:type', 'xd:power', 'xd:accuracy', 'xd:pp', 'xd:priority']);
  });

  test('names the Z-A timing, range and variant fields the dump gives, and not their markers', () => {
    const shot = { cooldown: 6, duration: 2, windUpFrames: 10, executionFrames: 20, range: { min: 0, max: 2, effective: 1 } };
    const zat = {
      move: (num: number) => ({ plusPower: num === 1 ? 50 : undefined, roguePower: num === 1 ? 70 : undefined }),
      moveNumbers: () => [1, 2],
      timing: (num: number) => (num === 1 ? shot : undefined),
    } as never;
    const bulbapedia = { extracts: { 'legends-za-moves': [{ num: 1, variant: 'plus', power: 60 }] } } as never;
    const fields = sourced({ moves: { pound: move('pound', { num: 1 }), cut: move('cut', { num: 2 }) }, groups: ['legends-za'], zat, bulbapedia });
    expect(fields.filter(f => /cooldown|duration|Frames|range|plusMove|rogueMega/.test(f)))
      .toEqual(['cooldown', 'duration', 'windUpFrames', 'executionFrames', 'range', 'plusMove'].map(f => `legends-za:${f}`));
  });

  test('names the fields XD gives a Shadow move, and not its markers', () => {
    const rush = move('shadow-rush', { type: 'shadow', pp: 5, critRatio: marker('no-source') });
    expect(sourced({ moves: { 'shadow-rush': rush }, groups: ['xd'] })).toEqual(['xd:pp', 'xd:flags']);
  });

  test('names the Legends: Arceus fields a source gives, and not the unsourced ones', () => {
    const serebii = { data: { arceus: { effects: [] } }, arceus: () => ({ power: 40, accuracy: 100 }), arceusCrit: () => undefined, styleRow: () => undefined, effectRow: () => undefined } as never;
    expect(sourced({ moves: { pound: move('pound', { num: 1 }) }, groups: ['legends-arceus'], resolved: { pound: { 'legends-arceus': values } }, serebii, pkhex: { arceusPp: () => 25 } as never }))
      .toEqual(['legends-arceus:power', 'legends-arceus:accuracy', 'legends-arceus:pp']);
  });

  test('marks the type of Growth in Z-A', () => {
    const out = build({ moves: { growth: move('growth') }, groups: ['legends-za'], resolved: { growth: { 'legends-za': values } } });
    expect(historyOf(out, 'growth')!['legends-za']!.type).toEqual(marker('no-source'));
  });

  test('leaves a redacted text out of every overlay', () => {
    const out = build({ moves: { pound: move('pound') }, groups: ['legends-za'], redacted: (_, field) => field === 'effect' });
    expect(historyOf(out, 'pound')!['legends-za']).not.toHaveProperty('effect');
  });
});

describe('pkmnMoveEffects', () => {
  const effects = (showdown: string, introducedIn: number, generation: number, group: string) =>
    pkmnMoveEffects({ introducedIn, sourceIds: { showdown } }, generation, group);

  test('lays a mod secondary over the generation entry', () => {
    expect(effects('blizzard', 1, 1, 'red-blue')!.ailments).toEqual([{ status: 'frz', target: 'target', chance: 10 }]);
    expect(effects('blizzard', 1, 1, 'red-green-japan')!.ailments).toEqual([{ status: 'frz', target: 'target', chance: 30 }]);
  });

  test('drops the ailment a mod removes', () => {
    expect(effects('freezedry', 6, 9, 'scarlet-violet')!.ailments).toBeDefined();
    expect(effects('freezedry', 6, 9, 'champions')).not.toHaveProperty('ailments');
  });

  test('keeps the ailment a mod only moves into code', () => {
    expect(effects('curse', 2, 9, 'champions')!.ailments).toEqual([{ volatile: 'curse', target: 'target' }]);
  });

  test('gives nothing before the move exists', () => {
    expect(effects('freezedry', 6, 5, 'black-white')).toBeUndefined();
  });
});

describe('the order of the settled sources', () => {
  const page = { data: { arceus: { effects: [] } }, arceus: () => ({ power: 65, accuracy: 90 }), arceusCrit: () => undefined, styleRow: () => undefined, effectRow: () => undefined } as never;

  test('XD’s table wins over the layers, and a move in no table keeps them', () => {
    const xd = { move: (id: string) => (id === 'pound' ? { type: 'rock', power: 50, accuracy: 90, pp: 20, priority: 1 } : undefined) } as never;
    const out = build({ moves: { pound: move('pound'), cut: move('cut') }, groups: ['xd'], resolved: { pound: { xd: values }, cut: { xd: { ...values, pp: 30 } } }, xd });
    expect(historyOf(out, 'pound')!.xd).toEqual({ type: 'rock', power: 50, accuracy: 90, pp: 20, priority: 1 });
    expect(historyOf(out, 'cut')!.xd).toEqual({ pp: 30 });
  });

  test('the Z-A datamine wins over the layers and the marker, and a variable power is none-in-this-game', () => {
    const zat = { move: () => ({ type: 'fire', power: null }), moveNumbers: () => [], timing: () => undefined } as never;
    const overlay = historyOf(build({ moves: { pound: move('pound', { num: 1 }) }, groups: ['legends-za'], resolved: { pound: { 'legends-za': values } }, zat }), 'pound')!['legends-za']!;
    expect(overlay).toMatchObject({ type: 'fire', power: marker('none-in-this-game'), pp: marker('no-source') });
    expect(overlay).not.toHaveProperty('drain');
  });

  test('Legends: Arceus takes its fills, and holds no-source with no fill', () => {
    const run = (serebii: never) => historyOf(build({ moves: { pound: move('pound', { num: 1 }) }, groups: ['legends-arceus'], resolved: { pound: { 'legends-arceus': values } }, serebii }), 'pound')!['legends-arceus']!;
    expect(run(page)).toMatchObject({ power: 65, accuracy: 90, pp: marker('no-source') });
    expect(run(undefined as never)).toMatchObject({ power: marker('no-source'), accuracy: marker('no-source') });
  });

  test('Champions PP is Serebii’s, over the mod’s rule, over the layers', () => {
    const run = (serebii: never) => historyOf(build({ moves: { spore: move('spore', { pp: 15, sourceIds: { showdown: 'spore' } }) }, groups: ['champions'], resolved: { spore: { champions: { ...values, pp: 40 } } }, serebii }), 'spore')!.champions!.pp;
    expect(run({ championsPp: () => 12, data: { arceus: { effects: [] } } } as never)).toBe(12);
    expect(run(undefined as never)).toBe(16);
  });
});
