import { describe, expect, test } from 'bun:test';
import { marker } from '../../scripts/history/markers';
import { buildMoveHistory } from '../../scripts/history/moveOverlays';
import { extractZaMoves, zaCooldowns, ZA_MOVES_PAGE, type ZaMoveRow } from '../../scripts/history/zaMoves';
import { proseProblems } from '../../scripts/history/bulbapediaSource';

const row = (num: number, name: string, power: string, cooldown: string) =>
  `|-style='background:#fff;'\n| ${num}\n| {{m|${name}}}\n{{typetable|Normal}}\n{{statustable|Physical}}\n| ${power}\n| —\n| ${cooldown}\n| 10\n| 20\n| 0.5\n| 2\n| 99\n`;
const table = (rows: string[]) => `header\n{|\n|-\n${rows.join('')}|}\n`;
const FILLER = Array.from({ length: 200 }, (_, i) => row(100 + i, `Move ${i}`, '40', '6'));

describe('extractZaMoves', () => {
  test('reads the base rows: power (with hit counts and dashes) and cooldown', () => {
    const rows = extractZaMoves(table([row(4, 'Comet Punch', '30 <sub>×5</sub>', '6'), row(14, 'Swords Dance', '—', '15'), ...FILLER]), 'p');
    expect(rows.slice(0, 2)).toEqual([{ num: 4, power: 30, cooldown: 6 }, { num: 14, power: null, cooldown: 15 }]);
    expect(proseProblems(rows)).toEqual([]);
  });

  test('drops the Plus Move (1000+) and Rogue (2000+) variant rows', () => {
    const rows = extractZaMoves(table([row(4, 'Comet Punch', '30', '6'), row(1004, 'Comet Punch', '35', '7'), row(2004, 'Comet Punch', '20', '0'), ...FILLER]), 'p');
    expect(rows.map(r => r.num)).not.toContain(1004);
    expect(rows.map(r => r.num)).not.toContain(2004);
    expect(rows).toHaveLength(201);
  });

  test('fails on a row with the wrong cell count, a bad cooldown, a repeated move or a short list', () => {
    expect(() => extractZaMoves(table([`|-\n| 4\n| {{m|X}}\n| 30\n`]), 'p')).toThrow('not 10');
    expect(() => extractZaMoves(table([row(4, 'X', '30', 'six'), ...FILLER]), 'p')).toThrow('cooldown cell');
    expect(() => extractZaMoves(table([row(4, 'X', '30', '6'), row(4, 'X', '30', '6'), ...FILLER]), 'p')).toThrow('twice');
    expect(() => extractZaMoves(table([row(4, 'X', '30', '6')]), 'p')).toThrow('1 base move rows');
  });
});

describe('zaCooldowns', () => {
  const dump = { move: (num: number) => (num === 4 ? { type: 'normal', power: 30 } : num === 14 ? { type: 'normal', power: null } : num === 5 ? { type: 'normal', power: 50 } : undefined) } as never;
  const rows: ZaMoveRow[] = [{ num: 4, power: 30, cooldown: 6 }, { num: 14, power: null, cooldown: 15 }, { num: 5, power: 60, cooldown: 7 }, { num: 99, power: 10, cooldown: 3 }];

  test('keeps a cooldown where the power agrees with the dump and drops a power conflict and a move the dump lacks', () => {
    const out = zaCooldowns(rows, dump);
    expect([...out.byNum]).toEqual([[4, 6], [14, 15]]);
    expect(out.powerConflicts).toEqual([5]);
  });

  test('ships nothing without the dump or the page', () => {
    expect(zaCooldowns(rows, undefined).byNum.size).toBe(0);
    expect(zaCooldowns(undefined, dump).byNum.size).toBe(0);
  });
});

describe('the cooldown in move history', () => {
  const move = (id: string, num: number) => ({ id, num, type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, priority: 0, target: 'normal', flags: [] }) as never;
  const bulbapedia = { site: '', retrieved: null, pages: {}, revisions: {}, extracts: { [ZA_MOVES_PAGE]: [{ num: 4, power: 30, cooldown: 6 }, { num: 5, power: 60, cooldown: 7 }] } };
  const zat = { move: (num: number) => ({ type: 'normal', power: num === 4 ? 30 : 50 }) } as never;
  const values = { type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, priority: 0, target: 'normal' };
  const build = (groups: string[]) => buildMoveHistory({
    moves: { 'comet-punch': move('comet-punch', 4), 'pay-day': move('pay-day', 5), 'tackle': move('tackle', 33) }, groups, rosters: {}, redacted: () => false, effects: () => ({}), zat, bulbapedia,
    resolved: Object.fromEntries(['comet-punch', 'pay-day', 'tackle'].map(id => [id, Object.fromEntries(groups.map(g => [g, values]))])),
  });
  const cooldown = (out: ReturnType<typeof build>, id: string, group: string) => (out[id] as { history?: Record<string, Record<string, unknown>> }).history?.[group]?.cooldown;

  test('both Z-A groups carry the number, or no-source for a power conflict or a move the table lacks', () => {
    const out = build(['legends-za', 'mega-dimension']);
    for (const group of ['legends-za', 'mega-dimension']) {
      expect(cooldown(out, 'comet-punch', group)).toBe(6);
      expect(cooldown(out, 'pay-day', group)).toEqual(marker('no-source'));
      expect(cooldown(out, 'tackle', group)).toEqual(marker('no-source'));
    }
  });

  test('no other group has the field', () => {
    const out = build(['legends-arceus', 'scarlet-violet']);
    for (const id of ['comet-punch', 'pay-day', 'tackle']) {
      for (const group of ['legends-arceus', 'scarlet-violet']) expect(cooldown(out, id, group)).toBeUndefined();
    }
  });
});
