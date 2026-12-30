import { describe, expect, test } from 'bun:test';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildEateries, type EateryInput } from '../../scripts/build/eateries';
import { toId } from '../../scripts/ids/toId';

const fixture = (name: string) => JSON.parse(gunzipSync(readFileSync(join(import.meta.dirname, `../fixtures/pipeline/${name}.json.gz`))).toString('utf-8'));
const { extracts } = fixture('bulbapedia');
const checks = fixture('eateryChecks');
const everything = { has: () => true };

const input = (over: Partial<EateryInput> = {}): EateryInput => ({
  items: everything, locations: everything, types: everything, mealPowers: everything, pokeblockColors: [{ item: 'cheri-berry', color: 'blue' }],
  paldea: extracts['paldea-eateries'], cafes: extracts['za-cafes'], juiceBerries: extracts['juice-berries'], alola: extracts['alola-cafes'],
  cafeItems: extracts['alola-cafe-items'], checks, excused: () => true, ...over,
});

describe('the eatery build', () => {
  const { eateries, findings } = buildEateries(input());
  const dishes = eateries['paldea-meals'].eateries.flatMap(e => e.dishes);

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
