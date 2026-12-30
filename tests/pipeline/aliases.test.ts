import { expect, test } from 'bun:test';
import { buildAliases } from '../../scripts/pipeline/aliases';

const was = (name: string) => ({ history: { 'x-y': { name } } });

test('an old name is an alias only where it names one record and is no current or renamed ID', () => {
  const moves = {
    'high-jump-kick': was('Hi Jump Kick'),
    a: was('Shared Name'), b: was('Shared Name'),
    c: was('High Jump Kick'),
    d: was('Renamed Away'),
  };
  expect(buildAliases({ moves, items: {} }, { moves: { 'renamed-away': 'a' } })).toEqual({ moves: { 'hi-jump-kick': 'high-jump-kick' } });
});
