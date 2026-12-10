import { describe, expect, test } from 'bun:test';
import { checkChampionsLearnsets, PRESENCE_CHECKS } from '../../scripts/checks/presence.ts';

describe('check champions-learnsets (ticket 096)', () => {
  const file = (...groups: string[]) => ({ versionGroups: Object.fromEntries(groups.map(g => [g, {}])) });

  test('passes when every present and unobtainable forme has a champions learnset', () => {
    expect(checkChampionsLearnsets({ present: ['a', 'b'], unobtainable: ['c'] }, { a: file('champions'), b: file('champions', 'sun-moon'), c: file('champions') })).toEqual([]);
  });

  test('fails on a present forme with no file or no champions group, and names it', () => {
    const findings = checkChampionsLearnsets({ present: ['a', 'b', 'c'] }, { a: file('champions'), b: file('sun-moon') });
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ severity: 'error', check: PRESENCE_CHECKS.championsLearnsets });
    expect(findings[0]!.message).toContain('2 present formes with no champions learnset');
    expect(findings[0]!.message).toContain('b, c');
  });

  test('has nothing to check without a champions roster', () => {
    expect(checkChampionsLearnsets(undefined, {})).toEqual([]);
  });
});
