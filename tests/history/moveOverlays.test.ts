import { describe, expect, test } from 'bun:test';
import { marker } from '../../scripts/history/markers';
import { buildMoveHistory, type MoveHistoryInput } from '../../scripts/history/moveOverlays';

const move = (id: string, extra: Record<string, unknown> = {}) =>
  ({ id, type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, priority: 0, target: 'normal', flags: ['contact'], ...extra }) as never;

const values = { type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, priority: 0, target: 'normal' };

const build = (over: Partial<MoveHistoryInput> & { moves: MoveHistoryInput['moves'] }) =>
  buildMoveHistory({ groups: ['red-blue'], rosters: {}, resolved: undefined, effects: () => ({ flags: ['contact'] }), redacted: () => false, ...over });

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
    expect(Object.keys(overlay)).toEqual(['power', 'accuracy', 'pp', 'critRatio', 'effect', 'shortEffect', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko']);
    expect(overlay.pp).toEqual(marker('no-source'));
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
