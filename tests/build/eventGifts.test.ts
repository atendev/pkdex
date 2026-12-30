import { describe, expect, test } from 'bun:test';
import { buildEventGifts, eventFormeOf, type EventGiftLookups } from '../../scripts/build/eventGifts';
import { PKHEX_EVENT_SOURCE_NAMES, type PkhexEventData, type PkhexEventRow, type PkhexEventSource } from '../../scripts/history/pkhexEventSource';
import type { FormeEvent } from '../../src/records';

const data = (rows: Partial<Record<PkhexEventSource, PkhexEventRow[]>>): PkhexEventData => ({
  repo: '', commit: '', files: {},
  sources: Object.fromEntries(PKHEX_EVENT_SOURCE_NAMES.map(name => [name, { cards: 0, rows: rows[name] ?? [] }])) as PkhexEventData['sources'],
});

const lookups: EventGiftLookups = {
  formeId: species => (species === 25 ? 'pikachu' : undefined),
  moveId: move => ({ 1: 'pound', 2: 'surf' })[move],
  abilities: () => ({ first: 'static', hidden: 'lightning-rod' }),
};

const row = (over: Partial<PkhexEventRow> = {}): PkhexEventRow => ({ species: 25, form: 0, level: 10, moves: [1, 2], ...over });
const build = (rows: Partial<Record<PkhexEventSource, PkhexEventRow[]>>, existing: FormeEvent[] = []) =>
  buildEventGifts({ data: data(rows), existing: new Map([['pikachu', existing]]), lookups }).get('pikachu');

describe('buildEventGifts', () => {
  test('writes only FormeEvent fields, with the version group of the source', () => {
    expect(build({ wa9: [row({ shiny: 'always', gender: 1, nature: 0, ability: 2, ball: 16, perfectIvs: 3 })] })).toEqual([
      { generation: 9, level: 10, moves: ['pound', 'surf'], shiny: 'always', gender: 'F', nature: 'hardy', abilities: ['lightning-rod'], hiddenAbility: true, perfectIvs: 3, ball: 'cherish-ball', versionGroup: 'legends-za' },
    ]);
  });

  test('adds nothing the forme has at the same generation, level and move set', () => {
    expect(build({ pgf: [row({ shiny: 'always' })] }, [{ generation: 5, level: 10, moves: ['surf', 'pound'] }])).toBeUndefined();
    expect(build({ pgf: [row()] }, [{ generation: 4, level: 10, moves: ['pound', 'surf'] }])).toHaveLength(1);
  });

  test('merges cards that agree on the distinct fields and keeps only what they share', () => {
    expect(build({ wc6: [row({ ball: 4, ability: 0 })], wc6full: [row({ moves: [2, 1], ball: 16, ability: 2 })] })).toEqual([
      { generation: 6, level: 10, moves: ['pound', 'surf'], abilities: ['lightning-rod', 'static'], hiddenAbility: true },
    ]);
    expect(build({ wc6: [row(), row({ shiny: 'possible' })] })).toHaveLength(2);
  });

  test('fails on an unknown species, move or ball', () => {
    expect(() => build({ pgf: [row({ species: 26 })] })).toThrow('unknown species 26');
    expect(() => build({ pgf: [row({ moves: [9] })] })).toThrow('unknown move 9');
    expect(() => build({ pgf: [row({ ball: 99 })] })).toThrow('unknown ball 99');
  });
});

describe('eventFormeOf', () => {
  const formeOf = eventFormeOf([{ forme: 'keldeo', national: 647, form: 0 }, { forme: 'tauros', national: 128, form: 0 }, { forme: 'a', national: 1, form: 0 }, { forme: 'b', national: 1, form: 0 }]);

  test('settles cosmetic and shared forms, and leaves an unknown one unknown', () => {
    expect([formeOf(128, 0), formeOf(666, 19), formeOf(666, 18), formeOf(25, 1), formeOf(647, 0), formeOf(128, 7)]).toEqual(['tauros', 'vivillon', 'vivillon-fancy', 'pikachu-original', 'keldeo', undefined]);
    expect(() => formeOf(1, 0)).toThrow('several formes');
  });
});
