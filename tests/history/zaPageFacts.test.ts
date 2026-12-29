import { describe, expect, test } from 'bun:test';
import { settleMoves, type MoveSettled } from '../../scripts/history/settleMoves';
import type { ZaTextport } from '../../scripts/history/zaTextport';
import { readZaDescription } from '../../scripts/history/zaEffects';
import { bulbapediaOf } from './bulbapediaOf';
import { extractZaMoves, zaVariants } from '../../scripts/history/zaMoves';

const timing = (duration: number) => ({ cooldown: 8, duration, windUpFrames: 1, executionFrames: 2, range: { min: 0, max: 1, effective: 1 } });
const durations: Record<number, number> = { 1: 4.5, 2: 0 };
const zat = {
  moveNumbers: () => [1, 2],
  move: () => ({}),
  timing: (num: number, variant?: string) => variant ? undefined : timing(durations[num]!),
} as unknown as ZaTextport;

const settle = (ids: Record<string, number>) => {
  const values: MoveSettled = {};
  const moves = Object.fromEntries(Object.entries(ids).map(([id, num]) => [id, { introducedIn: 1, sourceIds: {}, num }]));
  const { comparisons } = settleMoves({ moves, groups: [{ id: 'legends-za', generation: 9 }], effects: () => ({}), zat }, values);
  return { values, comparisons };
};

describe('Legends: Z-A page facts', () => {
  test("Power-Up Punch keeps the dump's 4.5 seconds and records the conflict", () => {
    const { values, comparisons } = settle({ 'power-up-punch': 1 });
    expect(values['power-up-punch']!['legends-za']!.duration).toEqual({ value: 4.5, source: 'za-textport' });
    expect(comparisons).toContainEqual({ kind: 'move', id: 'power-up-punch', fieldPath: 'duration', versionGroup: 'legends-za', a: { source: 'bulbapedia', value: 20 }, b: { source: 'za-textport', value: 4.5 } });
  });

  test("a move box's duration replaces the dump's 0", () => {
    expect(settle({ 'rage-fist': 2 }).values['rage-fist']!['legends-za']!.duration).toEqual({ value: 8, source: 'bulbapedia' });
  });

  test('Sheer Cold does not knock out and always freezes; Explosion costs all HP', () => {
    const { values } = settle({ 'sheer-cold': 1, explosion: 2 });
    expect(values['sheer-cold']!['legends-za']!.ohko).toEqual({ value: false, source: 'bulbapedia' });
    expect(values['sheer-cold']!['legends-za']!.ailments!.value).toEqual([{ status: 'freeze', target: 'target', chance: 100 }]);
    expect(values.explosion!['legends-za']!.hpCut!.value).toEqual([{ target: 'user', fraction: [1, 1], of: 'current' }]);
  });
});

describe('Legends: Z-A hit counts', () => {
  const row = (num: number, power: string) => `|-\n| ${num}\n| {{m|M}}\n| ${power}\n| —\n| 6\n| 10\n| 20\n| 0.5\n| 2\n| 99\n`;
  const rows = () => extractZaMoves(`{|\n${[row(1, '30 ×5'), row(1001, '30 ×6'), ...Array.from({ length: 200 }, (_, i) => row(100 + i, '40'))].join('')}|}`, 'p');

  test('reads the count of the base row and of the variant row', () => {
    expect(rows().slice(0, 2).map(r => r.hits)).toEqual([5, 6]);
  });

  test('gives a variant its own count', () => {
    const variants = zaVariants(rows(), {
      moveNumbers: () => [1],
      move: () => ({ plusPower: 25 }) as never,
      timing: () => timing(0),
    });
    expect(variants.plus.get(1)).toMatchObject({ power: 25, multihit: 6 });
  });
});

describe('Legends: Z-A effects', () => {
  const effects = (description: string, key: string, category: string) => {
    const bulbapedia = bulbapediaOf({ 'legends-za-move-pages': [readZaDescription(description, key, undefined)] });
    const values: MoveSettled = {};
    settleMoves({ moves: { [key]: { introducedIn: 1, sourceIds: {}, category } }, groups: [{ id: 'legends-za', generation: 9 }], effects: () => ({}), bulbapedia }, values);
    return values[key]!['legends-za']!;
  };

  test('ships the chance of a known effect with an unknown chance as no-source', () => {
    const bite = effects('The user bites. This may also make targets flinch.', 'bite', 'physical');
    expect(bite.ailments!.value).toEqual([{ volatile: 'flinch', target: 'target', chance: expect.objectContaining({ missing: 'no-source' }) }]);
  });

  test('reads a choice of statuses as one effect', () => {
    const triAttack = readZaDescription('Three beams. This may also leave targets burned, frozen, or paralyzed.', 'triattack', 20);
    expect(triAttack.ailments).toEqual([{ oneOf: ['burn', 'freeze', 'paralysis'], target: 'target', chance: 20 }]);
  });

  test('reads a stat list and who it lands on', () => {
    const row = readZaDescription("This lowers the user's Defense and Sp. Def stats for a short time.", 'closecombat', undefined);
    expect(row.stats).toEqual([{ stat: 'def', stages: -1, target: 'user' }, { stat: 'spd', stages: -1, target: 'user' }]);
  });

  test('a damaging move that names no effect has none, and a status move stays no-source', () => {
    expect(effects('The user tackles.', 'tackle', 'physical').ailments).toEqual({ value: undefined, source: 'bulbapedia' });
    expect(effects('The user splashes.', 'splash', 'status').ailments!.value).toMatchObject({ missing: 'no-source' });
  });
});
