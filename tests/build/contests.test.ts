import { expect, test } from 'bun:test';
import { buildContests, spectacularEffect } from '../../scripts/build/contests';

const rows = [{ appeal: 4, jam: 0, spellings: ['Quite an appealing move.', 'Quite the appealing move.'] }];
const move = (text: string, appeal = 4, jam?: number) => ({ key: 'x', type: 'Cool', appeal, text, ...(jam === undefined ? {} : { jam }) });

test('variants of one sentence share a number, and a blank jam takes the effect\'s', () => {
  expect(spectacularEffect(move('Quite the appealing move.'), rows)).toBe(1);
});

test('an unknown sentence or different hearts fail the build', () => {
  expect(() => spectacularEffect(move('New sentence.'), rows)).toThrow('does not list');
  expect(() => spectacularEffect(move('Quite an appealing move.', 3), rows)).toThrow('hearts');
});

const input = (over: Partial<Parameters<typeof buildContests>[0]> = {}): Parameters<typeof buildContests>[0] => ({
  moves: [{ id: 'rain-dance', sourceIds: { pokeapi: 'rain-dance' } }, { id: 'thunder', sourceIds: { pokeapi: 'thunder' } }],
  types: [{ id: 2, name: 'beauty', contesttypenames: [{ name: 'Beauty', flavor: 'Dry', color: 'Blue' }] }, { id: 5, name: 'tough', contesttypenames: [{ name: 'Tough', flavor: 'Sour', color: 'Yellow' }] }],
  moveContests: [{ id: 240, name: 'rain-dance', contest_type_id: 5, contest_effect_id: 3, super_contest_effect_id: null }],
  effects: [], superEffects: [], combos: [], superCombos: [], spectacularCombos: [], show: [],
  spectacular: [{ appeal: 2, jam: 0, spellings: ['A sentence.'] }],
  spectacularMove: id => (id === 'rain-dance' ? { key: 'raindance', type: 'Beautiful', appeal: 2, text: 'A sentence.' } : undefined),
  ...over,
});

test('Rain Dance is beauty in Omega Ruby and Alpha Sapphire and tough in Ruby and Sapphire', () => {
  const { contest, contestSpectacular } = buildContests(input()).moves['rain-dance']!;
  expect([contest!.type, contestSpectacular!.type]).toEqual(['tough', 'beauty']);
});

test('a combo move that lacks the block fails the build', () => {
  expect(() => buildContests(input({ spectacularCombos: [{ lead: 'Rain Dance', follows: ['Thunder'] }] }))).toThrow('thunder is in a contestSpectacular combo');
});
