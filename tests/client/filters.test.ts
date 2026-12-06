import { describe, expect, test } from 'bun:test';
import { matchesFilter } from '../../src/filters';
import { marker } from '../../scripts/history/markers';

describe('a row field that holds a Missing marker', () => {
  const row = { introducedIn: marker('no-source'), num: 4 };

  test('matches only { not }, never a value, a list or a range', () => {
    expect(matchesFilter(row, { introducedIn: 1 })).toBe(false);
    expect(matchesFilter(row, { introducedIn: [1, 2] })).toBe(false);
    expect(matchesFilter(row, { introducedIn: { min: 1, max: 9 } })).toBe(false);
    expect(matchesFilter(row, { introducedIn: { not: 1 } })).toBe(true);
  });

  test('{ not: [] } excludes everything, the marker too', () => {
    expect(matchesFilter(row, { introducedIn: { not: [] } })).toBe(false);
    expect(matchesFilter({ introducedIn: 1 }, { introducedIn: { not: [] } })).toBe(false);
  });

  test('a row with a value still matches by value', () => {
    expect(matchesFilter({ introducedIn: 1 }, { introducedIn: 1 })).toBe(true);
    expect(matchesFilter({ introducedIn: 1 }, { introducedIn: { not: 1 } })).toBe(false);
  });
});
