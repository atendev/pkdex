import { expect, test } from 'bun:test';
import { spectacularEffect } from '../../scripts/build/contests';

const rows = [{ appeal: 4, jam: 0, spellings: ['Quite an appealing move.', 'Quite the appealing move.'] }];
const move = (text: string, appeal = 4, jam?: number) => ({ key: 'x', type: 'Cool', appeal, text, ...(jam === undefined ? {} : { jam }) });

test('variants of one sentence share a number, and a blank jam takes the effect\'s', () => {
  expect(spectacularEffect(move('Quite the appealing move.'), rows)).toBe(1);
});

test('an unknown sentence or different hearts fail the build', () => {
  expect(() => spectacularEffect(move('New sentence.'), rows)).toThrow('does not list');
  expect(() => spectacularEffect(move('Quite an appealing move.', 3), rows)).toThrow('hearts');
});
