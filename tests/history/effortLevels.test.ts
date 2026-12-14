import { describe, expect, test } from 'bun:test';
import { buildEffortLevels } from '../../scripts/build/effortLevels';
import type { EffortLevelExtract, GritExtract } from '../../scripts/history/bulbapediaEffort';
import type { BulbapediaData } from '../../scripts/history/bulbapediaSource';
import type { PkhexData } from '../../scripts/history/pkhexSource';

const grit = [
  { item: 'grit-dust', minLevel: 0, maxLevel: 2 }, { item: 'grit-gravel', minLevel: 3, maxLevel: 5 },
  { item: 'grit-pebble', minLevel: 6, maxLevel: 8 }, { item: 'grit-rock', minLevel: 9, maxLevel: 9 },
];
const initial = [{ minIv: 31, level: 3 }, { minIv: 26, level: 2 }, { minIv: 20, level: 1 }, { minIv: 0, level: 0 }];
const multiplier = [0, 2, 3, 4, 7, 8, 9, 14, 15, 16, 25];

const bulbapedia = (page: Partial<EffortLevelExtract> = {}, gritPage: Partial<GritExtract> = {}, drop: string[] = []) => {
  const extracts: Record<string, unknown> = { effortLevel: { initial, grit, multiplier, ...page }, grit: { grit, ...gritPage } };
  for (const key of drop) delete extracts[key];
  return { extracts } as unknown as BulbapediaData;
};
const pkhex = (g: Partial<PkhexData['ganbaru']> = {}) => ({ ganbaru: { multiplier, bias: initial, trueMax: 10, ...g } }) as unknown as PkhexData;

const ITEMS = new Set(['potion']);
const MATERIALS = new Set(grit.map(b => b.item));
const GROUPS = new Set(['legends-arceus']);
const build = (b = bulbapedia(), p = pkhex(), items = ITEMS, groups = GROUPS, materials = MATERIALS) => buildEffortLevels(b, p, items, groups, materials);
const message = (run: () => unknown): string => { try { run(); } catch (e) { return (e as Error).message; } return ''; };

describe('buildEffortLevels', () => {
  test('builds the record of Legends: Arceus from the two pages and PKHeX', () => {
    expect(build()).toEqual({ 'legends-arceus': { id: 'legends-arceus', name: 'Legends: Arceus effort levels', versionGroups: ['legends-arceus'], initial, grit, multiplier } });
  });

  test('accepts a Grit item that is a shipped item as well as a drop material', () => {
    expect(Object.keys(build(bulbapedia(), pkhex(), new Set(grit.map(b => b.item)), GROUPS, new Set()))).toEqual(['legends-arceus']);
  });

  test('fails when PKHeX states another multiplier, starting level or highest level', () => {
    expect(message(() => build(bulbapedia(), pkhex({ multiplier: [0, 2, 3, 4, 7, 8, 9, 14, 15, 16, 26] })))).toContain('the multipliers differ from PKHeX');
    expect(message(() => build(bulbapedia(), pkhex({ bias: [{ minIv: 31, level: 3 }, { minIv: 25, level: 2 }, { minIv: 20, level: 1 }, { minIv: 0, level: 0 }] })))).toContain('the starting levels by IV differ from PKHeX');
    expect(message(() => build(bulbapedia(), pkhex({ trueMax: 9 })))).toContain("PKHeX's TrueMax is 9");
  });

  test('fails when the Effort level page and the Grit page state different bands', () => {
    const other = grit.map((b, i) => (i === 3 ? { ...b, minLevel: 8 } : b));
    expect(message(() => build(bulbapedia({}, { grit: other })))).toContain('state different Grit bands');
  });

  test('fails on an item that is neither a shipped item nor a drop material', () => {
    expect(message(() => build(bulbapedia(), pkhex(), ITEMS, GROUPS, new Set(['grit-dust', 'grit-gravel', 'grit-pebble'])))).toContain('grit-rock: neither a shipped item nor a drop material');
  });

  test('fails on a version group that does not exist', () => {
    expect(message(() => build(bulbapedia(), pkhex(), ITEMS, new Set(['scarlet-violet'])))).toContain('unknown version group legends-arceus');
  });

  test('fails when a page was not read', () => {
    expect(message(() => build(bulbapedia({}, {}, ['effortLevel'])))).toContain('the Effort level page was not read');
    expect(message(() => build(bulbapedia({}, {}, ['grit'])))).toContain('the Grit page was not read');
  });

  test('lists every problem at once and builds nothing', () => {
    const text = message(() => build(bulbapedia(), pkhex({ trueMax: 9, multiplier: [0] }), ITEMS, new Set(), new Set()));
    expect(text).toContain('grit-dust: neither');
    expect(text).toContain('unknown version group');
    expect(text).toContain('differ from PKHeX');
  });
});
