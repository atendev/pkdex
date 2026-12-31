import { describe, expect, test } from 'bun:test';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildEateries, type EateryInput } from '../../scripts/build/eateries';
import { toId } from '../../scripts/ids/toId';
import { STEPS } from '../../scripts/pipeline/steps';

const fixture = (name: string) => JSON.parse(gunzipSync(readFileSync(join(import.meta.dirname, `../fixtures/pipeline/${name}.json.gz`))).toString('utf-8'));
const { extracts } = fixture('bulbapedia');
const checks = fixture('eateryChecks');
const everything = { has: () => true };

const input = (over: Partial<EateryInput> = {}): EateryInput => ({
  items: everything, locations: everything, types: everything, mealPowers: everything, pokeblockColors: [{ item: 'cheri-berry', color: 'blue' }],
  paldea: extracts['paldea-eateries'], cafes: extracts['za-cafes'], juiceBerries: extracts['juice-berries'], alola: extracts['alola-cafes'],
  cafeItems: extracts['alola-cafe-items'], cafeRewards: extracts['battle-cafe'], buffet: extracts['battle-buffet'], foodCourt: extracts['mauville-food-court'], checks, excused: () => true, ...over,
});

describe('the eatery build', () => {
  const { eateries, findings } = buildEateries(input());
  const dishes = eateries['paldea-meals'].eateries.flatMap(e => e.dishes);

  // A dish may share its name with an item (`Potato Tortilla` is also a sandwich ingredient), so this is about records, not IDs.
  test('none of the food becomes an Item or Shop record: the step makes only eatery files, and no step reads them', () => {
    expect(STEPS.find(s => s.name === 'eateries')!.outputs).toEqual(['eateries', 'eateryFindings']);
    expect(STEPS.filter(s => s.inputs.includes('eateries')).map(s => s.name)).toEqual([]);
  });

  test('a level that differs from Serebii must be recorded', () => {
    const other = { ...checks, meals: checks.meals.map((m: { name: string; mealPowers: { level: number }[] }) => (m.name === 'Zesty Sandwich' ? { ...m, mealPowers: m.mealPowers.map(p => ({ ...p, level: 3 })) } : m)) };
    expect(() => buildEateries(input({ checks: other, excused: key => !key.includes('zesty') }))).toThrow('eatery:zesty-sandwich:mealPowerLevels:scarlet-violet');
  });

  test('ships 19 eateries, 87 dishes, 17 cafés, 126 café rows and 67 Juice Shoppe Berries', () => {
    expect(eateries['paldea-meals'].eateries).toHaveLength(19);
    expect(dishes).toHaveLength(87);
    expect(eateries['lumiose-cafes'].cafes).toHaveLength(17);
    expect(eateries['lumiose-cafes'].cafes.flatMap(c => Object.values(c.menus).flat())).toHaveLength(126);
    expect(eateries['juice-shoppe'].berries).toHaveLength(67);
  });

  test('a text Serebii words differently is left out and listed, and a level Serebii lacks is a marker', () => {
    expect(dishes.find(d => d.id === 'jam-sandwich')).not.toHaveProperty('text');
    expect(findings.find(f => f.check === 'second-source-text')!.message).toContain('Jam Sandwich');
    expect(dishes.find(d => d.id === 'lemon-soda')!.mealPowers.find(p => p.type === 'water')!.level).toBe(1);
    expect(dishes.find(d => d.id === 'quesadilla')!.mealPowers.find(p => p.type === 'grass')!.level).toMatchObject({ missing: 'no-source' });
    expect(findings.map(f => f.check)).toContain('eatery-berry-colors');
  });

  test('only the two menus of Sushi High Roller name their branches', () => {
    expect(eateries['paldea-meals'].eateries.filter(e => e.dishes.some(d => d.locations)).map(e => e.id)).toEqual(['sushi-high-roller-paldea']);
    expect(eateries['paldea-meals'].eateries.find(e => e.id === 'sushi-high-roller-paldea')!.dishes.every(d => d.locations)).toBe(true);
  });

  test('a café row or a Berry too few fails the build', () => {
    expect(() => buildEateries(input({ juiceBerries: extracts['juice-berries'].slice(1) }))).toThrow('66 juiceBerries');
    expect(() => buildEateries(input({ paldea: extracts['paldea-eateries'].slice(1) }))).toThrow('18 eateries');
  });

  test('a difference from Serebii must be recorded', () => {
    expect(() => buildEateries(input({ excused: key => !key.includes('cafe-gallant') }))).toThrow(`eatery:${toId('Café Gallant')}:price.sparklingwater:legends-za`);
  });
});

describe('the battle reward files', () => {
  const { eateries, findings } = buildEateries(input());
  const cafe = eateries['battle-cafe'];
  const buffet = eateries['battle-buffet'];
  const court = eateries['mauville-food-court'];

  test('ship 23 café rewards, 21 per town', () => {
    expect(cafe.rewards).toHaveLength(23);
    for (const town of cafe.locations) expect(cafe.rewards.filter(r => !r.locations || r.locations.includes(town))).toHaveLength(21);
  });

  test('ship 9 dishes, 3 covers, 5 serving lines, 4 reward tiers and 3 meals', () => {
    expect(buffet.dishes).toHaveLength(9);
    expect(buffet.covers).toHaveLength(3);
    expect(buffet.servings.map(s => s.count)).toEqual([1, 2, 3, 4, 5]);
    expect(buffet.rewards.map(r => r.minScore)).toEqual([50, 35, 25, 0]);
    expect(court.meals.map(m => m.id)).toEqual(['village-sub-combo', 'magnemite-croquette', 'mauville-ramen-bowl']);
  });

  test('give every random choice an odds marker that never says the odds are equal', () => {
    const berry = court.meals[0]!.rewards.allTrainersBeaten[0]!;
    const odds = [cafe.odds, buffet.line.startingServings.odds, buffet.line.dishOdds, buffet.line.trainerPerDish.odds, 'odds' in berry ? berry.odds : undefined];
    for (const o of odds) expect(o).toEqual({ missing: 'no-source', note: 'random, odds unknown' });
  });

  test('keep the page\'s prizes, games and conditions', () => {
    const ramen = court.meals[2]!;
    expect(ramen.condition).toEqual({ story: 'delta-episode' });
    expect(ramen.rewards).toEqual({
      exactTurns: [{ item: 'big-nugget', count: 2 }],
      allTrainersBeaten: [{ item: 'deep-sea-tooth', count: 1, games: ['omega-ruby'] }, { item: 'deep-sea-scale', count: 1, games: ['alpha-sapphire'] }],
    });
  });

  test('leave out a buffet name or line that Serebii lacks, and keep one it has', () => {
    expect(buffet.dishes[0]!.name).toMatchObject({ missing: 'no-source', note: expect.stringContaining('Chansey omelette') });
    expect(buffet.servings[0]).not.toHaveProperty('text');
    expect(findings.find(f => f.check === 'second-source-text' && f.message.startsWith('battle-buffet'))!.message).toContain('Chansey omelette');
    const has = buildEateries(input({ checks: { ...checks, buffet: `${checks.buffet} chansey omelette` } }));
    expect(has.eateries['battle-buffet'].dishes[0]!.name).toBe('Chansey omelette');
  });

  test('hold no trainer teams', () => {
    expect(JSON.stringify([cafe, buffet, court])).not.toMatch(/"(team|pokemon|moves)"/);
  });

  test('need each difference from Serebii recorded', () => {
    expect(() => buildEateries(input({ excused: key => !key.includes('expcandyxl') }))).toThrow('eatery:battle-cafe:rewards.wyndon.expcandyxl:sword-shield');
  });

  test('a reward or a dish too few fails the build', () => {
    expect(() => buildEateries(input({ cafeRewards: extracts['battle-cafe'].slice(1) }))).toThrow('22 cafeRewards');
    expect(() => buildEateries(input({ buffet: { ...extracts['battle-buffet'], dishes: extracts['battle-buffet'].dishes.slice(1) } }))).toThrow('8 dishes');
  });
});
