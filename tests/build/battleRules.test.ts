import { describe, expect, test } from 'bun:test';
import { buildBattleRules } from '../../scripts/build/battleRules.ts';
import { BattleRulesSchema } from '../../scripts/schema/battleRules.ts';

const known = new Proxy({}, { get: () => ({}) }) as Readonly<Record<string, unknown>>;

describe('battle rules', () => {
  const file = buildBattleRules(known);

  test('parses with the schema and stays under 1 MB', () => {
    expect(BattleRulesSchema.safeParse(file).success).toBe(true);
    expect(JSON.stringify(file).length).toBeLessThan(1_000_000);
  });

  test('throws on an unknown version group', () => {
    expect(() => buildBattleRules({})).toThrow('unknown version group');
  });

  test('holds spot values', () => {
    expect(file.plusMove.find(r => r.id === 'damage')?.value).toBe(1.2);
    expect(file.plusMove.find(r => r.id === 'super-effective-damage')?.value).toBe(1.3);
    expect(file.balls.find(r => r.ball === 'quick-ball' && r.versionGroups.includes('platinum'))?.value).toBe(4);
    expect(file.friendship.find(r => r.action === 'level-up' && r.versionGroups.includes('emerald'))?.changes).toEqual([5, 3, 2]);
  });
});
