import { describe, expect, test } from 'bun:test';
import { loadBase } from '../../scripts/history/base';
import { PKMN_MODS } from '../../scripts/history/mods';
import type { ShowdownMod } from '../../scripts/history/showdownSource';
import { readZaMod } from '../../scripts/history/zaMod';

const files = {
  'formats-data.ts': "export const FormatsData = { starmie: { isNonstandard: null }, aegislashblade: {}, mew: { isNonstandard: 'Past' } };",
  'learnsets.ts': "export const Learnsets = { starmie: { learnset: { surf: ['9M'] } }, tatsugiristretchy: {} };",
  'pokedex.ts': 'export const Pokedex = { starmiemega: { inherit: true, baseStats: { hp: 60, atk: 140, def: 105, spa: 130, spd: 105, spe: 120 } } };',
  'scripts.ts': "export const Scripts = { gen: 9, inherit: 'gen9' };",
};
const mod = (override: Record<string, string> = {}): ShowdownMod => ({ commit: 'x', files: { ...files, ...override } });

describe('gen9legends reader', () => {
  test('reads presence from formats-data and learnsets, and the mega stats', () => {
    const za = readZaMod(mod());
    expect([...za.formes]).toEqual([['starmie', true], ['aegislashblade', true], ['mew', false]]);
    expect([...za.moves]).toEqual(['surf']);
    expect([...za.learnsets.keys()]).toEqual(['starmie']);
    expect(za.baseStats.get('starmiemega')?.atk).toBe(140);
  });

  test('refuses a file or an override it does not read', () => {
    expect(() => readZaMod(mod({ 'moves.ts': 'export const Moves = {};' }))).toThrow('moves.ts');
    expect(() => readZaMod(mod({ 'pokedex.ts': "export const Pokedex = { mew: { inherit: true, types: ['Fire'] } };" }))).toThrow('types');
  });
});

describe('generation base', () => {
  test("gives the generation's own value and no Future entry", () => {
    expect(loadBase(1).move('bite')?.type).toBe('Normal');
    expect(loadBase(9).move('bite')?.type).toBe('Dark');
    expect(loadBase(5).type('fairy')).toBeUndefined();
    expect(loadBase(1).species('chikorita')).toBeUndefined();
    expect(() => loadBase(10)).toThrow('10');
  });
});

test('the BDSP and Legends: Arceus mods come from @pkmn/sim', () => {
  expect(PKMN_MODS['brilliant-diamond-shining-pearl']!.data.Moves).toBeDefined();
  expect(Object.keys(PKMN_MODS['legends-arceus']!.data.FormatsData!).length).toBeGreaterThan(0);
});
