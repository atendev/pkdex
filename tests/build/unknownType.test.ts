import { expect, test } from 'bun:test';
import { pkmnUnknownGenerations, UNKNOWN_GENERATIONS, unknownTypeProblem } from '../../scripts/build/types';

test('the ??? generations are read from UNKNOWN_TYPE and match @pkmn/data on the real Dex', () => {
  expect([...UNKNOWN_GENERATIONS]).toEqual([2, 3, 4]);
  expect(pkmnUnknownGenerations()).toEqual([2, 3, 4]);
});

test('unknownTypeProblem accepts [2, 3, 4] and fails any other holding', () => {
  expect(unknownTypeProblem([2, 3, 4])).toBeUndefined();
  expect(unknownTypeProblem([2, 3])).toContain('[2, 3]');
  expect(unknownTypeProblem([])).toContain('generations []');
  expect(unknownTypeProblem([2, 3, 4, 5])).toContain('[2, 3, 4, 5]');
});

test('pkmnUnknownGenerations reads which generations list ???', () => {
  const fake = { get: (g: number) => ({ types: { get: () => ({ exists: g >= 2 && g <= 5 }) } }) };
  expect(pkmnUnknownGenerations(fake as never)).toEqual([2, 3, 4, 5]);
});
