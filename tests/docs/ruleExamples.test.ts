import { describe, expect, test } from 'bun:test';
import { buildBattleRules } from '../../scripts/build/battleRules.ts';
import { buildStatRules } from '../../scripts/build/statRules.ts';
import { battleRulesIntro, statRulesIntro } from '../../scripts/docs/rulesPages.ts';

const anyGroup = new Proxy({}, { get: () => true }) as Record<string, unknown>;
const stats = buildStatRules(anyGroup);
const battle = buildBattleRules(anyGroup);
const floor = Math.floor;

const rule = (group: string) => stats.rules.find(r => r.versionGroups.includes(group))!;
const value = (list: 'damage' | 'catch' | 'experience', group: string, id: string): number => {
  const found = battle[list].find(r => r.id === id && !r.when && r.versionGroups.includes(group))!.value;
  return Array.isArray(found) ? found[0]! / found[1]! : (found as number);
};
const written = (page: string[], result: number) => expect(page.join('\n')).toMatch(new RegExp(`\\b${result}\``));

describe('worked examples of the stat formulas', () => {
  const page = statRulesIntro().join('\n');
  const ends = (result: number) => expect(page).toMatch(new RegExp(`\\b${result}\``));

  test('Generation 1', () => {
    const c = rule('yellow').constants;
    const bonus = floor(Math.min(c.statExperienceRootMax!, Math.ceil(Math.sqrt(22850))) / c.statExperienceDivisor!);
    ends(floor(((35 + 7) * c.dvMultiplier! + bonus) * 81 / c.levelDivisor!) + 81 + c.hpLevelBonus!);
  });

  test('standard', () => {
    const { constants: c, natureMultipliers: n } = rule('scarlet-violet');
    const core = (base: number, iv: number, ev: number) => floor((c.baseMultiplier! * base + iv + floor(ev / c.effortDivisor!)) * 78 / c.levelDivisor!);
    ends(core(108, 24, 74) + 78 + c.hpLevelBonus!);
    ends(floor((core(130, 12, 190) + c.otherBonus!) * n!.raised));
  });

  test("Let's Go", () => {
    const { constants: c, natureMultipliers: n, friendshipBonus: f, combatPower: cp } = rule('lets-go-pikachu-lets-go-eevee');
    const core = floor((c.baseMultiplier! * 55 + 31) * 50 / c.levelDivisor!);
    const percent = 100 + floor(f!.steps * 255 / f!.maxFriendship) * f!.percentPerStep;
    ends(floor(floor((core + c.otherBonus!) * n!.raised) * percent / 100) + 20);
    ends(Math.min(cp!.max, floor(400 * cp!.levelMultiplier * 50 / cp!.levelDivisor) + floor(60 * (cp!.awakeningLevelMultiplier * 50 / cp!.awakeningLevelDivisor + cp!.awakeningBonus))));
  });

  test('Legends: Arceus', () => {
    const c = rule('legends-arceus').constants;
    ends(floor((50 / c.hpLevelDivisor! + 1) * 100 + 50) + Math.round(50 / c.effortBonusDivisor!));
  });

  test('Champions', () => {
    const { constants: c, natureMultipliers: n } = rule('champions');
    ends(108 + 32 + c.hpBonus!);
    ends(floor((130 + 32 + c.otherBonus!) * n!.raised));
  });
});

describe('worked examples of the battle formulas', () => {
  const page = battleRulesIntro();
  const damage = (group: string) =>
    floor(floor(floor(50 * value('damage', group, 'level-multiplier') + value('damage', group, 'level-bonus')) * 90 * 150 / 120) / value('damage', group, 'divisor')) + value('damage', group, 'base-bonus');

  test('damage', () => {
    written(page, damage('scarlet-violet'));
    written(page, floor(damage('legends-za') * value('damage', 'legends-za', 'final')));
    const la = (id: string) => value('damage', 'legends-arceus', id);
    written(page, floor((la('attack-bonus') + 150 + la('level-multiplier') * 50) * 90 / (120 + la('defense-bonus')) / la('divisor')));
  });

  test('catching in Generations 3 and 4', () => {
    const a = floor((3 * 100 - 2 * 25) * 45 * 2 / 300);
    const b = floor(value('catch', 'emerald', 'shake-numerator') / floor(Math.sqrt(floor(Math.sqrt(floor(value('catch', 'emerald', 'shake-radicand') / a))))));
    expect(page.join('\n')).toContain(`\`a = ${a}\``);
    expect(page.join('\n')).toContain(`\`b = ${b}\``);
  });

  test('experience', () => {
    written(page, floor(142 * 50 / value('experience', 'emerald', 'flat-divisor')));
    written(page, floor(floor(142 * 50 / value('experience', 'sun-moon', 'scaled-divisor')) * ((2 * 50 + 10) / (50 + 50 + 10)) ** value('experience', 'sun-moon', 'level-ratio-exponent')) + 1);
  });
});

describe('rules the tickets name', () => {
  test('the Plus Move bonus is 1.2, or 1.3 when super effective', () => {
    expect(battle.plusMove.filter(r => r.id.endsWith('damage')).map(r => [r.id, r.value])).toEqual([['damage', 1.2], ['super-effective-damage', 1.3]]);
  });

  test('Pomeg lowers effort by 10 from Emerald on, except in XD', () => {
    const rows = stats.items.filter(r => r.item === 'pomeg-berry');
    const groups = rows.flatMap(r => r.versionGroups);
    expect(rows.every(r => r.amount === -10)).toBe(true);
    for (const group of ['emerald', 'platinum', 'x-y', 'scarlet-violet']) expect(groups).toContain(group);
    for (const group of ['ruby-sapphire', 'firered-leafgreen', 'colosseum', 'xd']) expect(groups).not.toContain(group);
    expect(rows.filter(r => r.dropsTo).flatMap(r => r.versionGroups)).toEqual(['diamond-pearl', 'platinum', 'heartgold-soulsilver']);
  });
});
