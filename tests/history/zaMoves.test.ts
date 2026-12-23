import { describe, expect, test } from 'bun:test';
import { marker } from '../../scripts/history/markers';
import { buildMoveHistory } from '../../scripts/history/moveOverlays';
import { extractZaMoves, zaCooldowns, zaVariants, ZA_MOVES_PAGE, type ZaMoveRow } from '../../scripts/history/zaMoves';
import { proseProblems } from '../../scripts/history/bulbapediaSource';

const row = (num: number, name: string, power: string, cooldown: string) =>
  `|-style='background:#fff;'\n| ${num}\n| {{m|${name}}}\n{{typetable|Normal}}\n{{statustable|Physical}}\n| ${power}\n| —\n| ${cooldown}\n| 10\n| 20\n| 0.5\n| 2\n| 99\n`;
const table = (rows: string[]) => `header\n{|\n|-\n${rows.join('')}|}\n`;
const FILLER = Array.from({ length: 200 }, (_, i) => row(100 + i, `Move ${i}`, '40', '6'));

describe('extractZaMoves', () => {
  test('reads the base rows: power (with hit counts and dashes) and cooldown', () => {
    const rows = extractZaMoves(table([row(4, 'Comet Punch', '30 <sub>×5</sub>', '6'), row(14, 'Swords Dance', '—', '15'), ...FILLER]), 'p');
    expect(rows.slice(0, 2)).toEqual([{ num: 4, variant: 'base', power: 30, cooldown: 6 }, { num: 14, variant: 'base', power: null, cooldown: 15 }]);
    expect(proseProblems(rows)).toEqual([]);
  });

  test('reads the Plus Move (1000+) and Rogue (2000+) rows under their base number and variant', () => {
    const rows = extractZaMoves(table([row(4, 'Comet Punch', '30', '6'), row(1004, 'Comet Punch', '36', '7'), row(2004, 'Comet Punch', '20', '0'), ...FILLER]), 'p');
    expect(rows.filter(r => r.num === 4)).toEqual([
      { num: 4, variant: 'base', power: 30, cooldown: 6 }, { num: 4, variant: 'plus', power: 36, cooldown: 7 }, { num: 4, variant: 'rogue', power: 20, cooldown: 0 },
    ]);
    expect(rows.filter(r => r.variant === 'base')).toHaveLength(201);
  });

  test('keeps a repeated row once and fails on a repeat that differs', () => {
    const twice = extractZaMoves(table([row(2304, 'Hyper Voice', '40', '8'), row(2304, 'Hyper Voice', '40', '8'), ...FILLER]), 'p');
    expect(twice.filter(r => r.variant === 'rogue')).toHaveLength(1);
    expect(() => extractZaMoves(table([row(2304, 'X', '40', '8'), row(2304, 'X', '45', '8'), ...FILLER]), 'p')).toThrow('twice with different values');
    expect(() => extractZaMoves(table([row(3004, 'X', '40', '8'), ...FILLER]), 'p')).toThrow('not a base, Plus Move or Rogue row');
  });

  test('fails on a row with the wrong cell count, a bad cooldown, a repeated move or a short list', () => {
    expect(() => extractZaMoves(table([`|-\n| 4\n| {{m|X}}\n| 30\n`]), 'p')).toThrow('not 10');
    expect(() => extractZaMoves(table([row(4, 'X', '30', 'six'), ...FILLER]), 'p')).toThrow('cooldown cell');
        expect(() => extractZaMoves(table([row(4, 'X', '30', '6')]), 'p')).toThrow('1 base move rows');
  });
});

describe('zaCooldowns', () => {
  const dump = { recast: (num: number) => ({ 4: 6, 14: 15, 5: 7 })[num], move: (num: number) => (num === 4 ? { type: 'normal', power: 30 } : num === 14 ? { type: 'normal', power: null } : num === 5 ? { type: 'normal', power: 50 } : undefined) } as never;
  const rows: ZaMoveRow[] = [{ num: 4, variant: 'base', power: 30, cooldown: 6 }, { num: 14, variant: 'base', power: null, cooldown: 15 }, { num: 5, variant: 'base', power: 60, cooldown: 7 }, { num: 99, variant: 'base', power: 10, cooldown: 3 }, { num: 4, variant: 'plus', power: 36, cooldown: 9 }];

  test('keeps a cooldown where the power agrees with the dump and drops a power conflict and a move the dump lacks', () => {
    const out = zaCooldowns(rows, dump);
    expect([...out.byNum]).toEqual([[4, 6], [14, 15]]);
    expect(out.conflicts).toEqual([5]);
    expect(zaCooldowns([{ num: 4, variant: 'base', power: 30, cooldown: 8 }], dump).conflicts).toEqual([4]);
  });

  test('ships nothing without the dump or the page', () => {
    expect(zaCooldowns(rows, undefined).byNum.size).toBe(0);
    expect(zaCooldowns(undefined, dump).byNum.size).toBe(0);
  });
});

describe('zaVariants', () => {
  const recast = (num: number, kind: string) => page.find(r => r.num === num && r.variant === kind)?.cooldown;
  const dump = (rows: Record<number, { plusPower?: number | null; roguePower?: number | null }>) => ({ recast, move: (num: number) => rows[num], moveNumbers: () => Object.keys(rows).map(Number) }) as never;
  const page: ZaMoveRow[] = [
    { num: 4, variant: 'plus', power: 36, cooldown: 9 }, { num: 14, variant: 'plus', power: null, cooldown: 15 }, { num: 594, variant: 'plus', power: 90, cooldown: 12 },
    { num: 4, variant: 'rogue', power: 20, cooldown: 0 }, { num: 6, variant: 'rogue', power: 30, cooldown: 2 }, { num: 5, variant: 'rogue', power: null, cooldown: 3 },
  ];

  test('ships the dump power of a Plus Move where the page power is 1.2 times it, and a Rogue power where the two are equal, with no power where both have a dash', () => {
    const out = zaVariants(page, dump({ 4: { plusPower: 30, roguePower: 20 }, 14: { plusPower: null }, 5: { roguePower: null }, 594: { plusPower: 75 } }));
    expect(out.plus.get(4)).toEqual({ power: 30, cooldown: 9 });
    expect(out.plus.get(594)).toEqual({ power: 75, cooldown: 12 });
    expect(out.plus.get(14)).toEqual({ cooldown: 15 });
    expect(out.rogue.get(4)).toEqual({ power: 20, cooldown: 0 });
    expect(out.rogue.get(5)).toEqual({ cooldown: 3 });
  });

  test('a power conflict and a variant only one source has give null, and a move with neither source is absent', () => {
    const out = zaVariants(page, dump({ 4: { plusPower: 36, roguePower: 25 }, 6: {}, 7: { roguePower: 40 }, 8: {} }));
    expect(out.plus.get(4)).toBeNull();
    expect(out.rogue.get(4)).toBeNull();
    expect(out.rogue.get(6)).toBeNull();
    expect(out.rogue.get(7)).toBeNull();
    expect([...out.plus.keys(), ...out.rogue.keys()].includes(8)).toBe(false);
  });

  test('a cooldown the dump does not give is a conflict', () => {
    const zat = { recast: () => 1, move: () => ({ plusPower: 30 }), moveNumbers: () => [4] } as never;
    expect(zaVariants(page, zat).plus.get(4)).toBeNull();
  });

  test('ships nothing without the dump', () => {
    expect(zaVariants(page, undefined).rogue.size).toBe(0);
  });
});

describe('the cooldown in move history', () => {
  const move = (id: string, num: number) => ({ id, num, type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, priority: 0, target: 'normal', flags: [] }) as never;
  const bulbapedia = { site: '', retrieved: null, pages: {}, revisions: {}, extracts: { [ZA_MOVES_PAGE]: [
    { num: 4, variant: 'base', power: 30, cooldown: 6 }, { num: 5, variant: 'base', power: 60, cooldown: 7 },
    { num: 4, variant: 'plus', power: 36, cooldown: 9 }, { num: 5, variant: 'plus', power: null, cooldown: 4 }, { num: 4, variant: 'rogue', power: 20, cooldown: 0 },
    { num: 34, variant: 'plus', power: 50, cooldown: 3 },
  ] } };
  const zat = {
    move: (num: number) => ({ type: 'normal', power: num === 4 ? 30 : 50, ...(num === 4 ? { plusPower: 30, roguePower: 20 } : num === 5 ? { plusPower: null } : num === 34 ? { plusPower: 50 } : {}) }),
    moveNumbers: () => [4, 5, 33, 34],
    recast: (num: number, kind = 'base') => bulbapedia.extracts[ZA_MOVES_PAGE]!.find(r => r.num === num && r.variant === kind)?.cooldown,
    timing: (num: number, kind = 'base') => (num === 4 ? { duration: kind === 'base' ? 15 : 8 } : undefined),
  } as never;
  const values = { type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, priority: 0, target: 'normal' };
  const build = (groups: string[]) => buildMoveHistory({
    moves: { 'comet-punch': move('comet-punch', 4), 'pay-day': move('pay-day', 5), 'tackle': move('tackle', 33), 'pound': move('pound', 34) }, groups, rosters: {}, redacted: () => false, effects: () => ({}), zat, bulbapedia,
    resolved: Object.fromEntries(['comet-punch', 'pay-day', 'tackle', 'pound'].map(id => [id, Object.fromEntries(groups.map(g => [g, values]))])),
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

  test('both Z-A groups carry the Plus Move and Rogue values, a marker for a conflict, and nothing without a variant', () => {
    const out = build(['legends-za', 'mega-dimension']);
    const field = (id: string, group: string, name: string) => (out[id] as { history?: Record<string, Record<string, unknown>> }).history?.[group]?.[name];
    for (const group of ['legends-za', 'mega-dimension']) {
      expect(field('comet-punch', group, 'plusMove')).toEqual({ power: 30, cooldown: 9, duration: 8 });
      expect(field('comet-punch', group, 'rogueMega')).toEqual({ power: 20, cooldown: 0, duration: 8 });
      expect(field('pay-day', group, 'plusMove')).toEqual({ cooldown: 4 });
      expect(field('pay-day', group, 'rogueMega')).toBeUndefined();
      expect(field('tackle', group, 'plusMove')).toBeUndefined();
      expect(field('pound', group, 'plusMove')).toEqual(marker('no-source'));
    }
  });

  test('both Z-A groups carry the dump timing, or no-source for a move with no row', () => {
    const out = build(['legends-za']);
    const field = (id: string, name: string) => (out[id] as { history?: Record<string, Record<string, unknown>> }).history?.['legends-za']?.[name];
    expect(field('comet-punch', 'duration')).toBe(15);
    expect(field('tackle', 'duration')).toEqual(marker('no-source'));
    expect(field('tackle', 'range')).toEqual(marker('no-source'));
  });

  test('no other group has the field', () => {
    const out = build(['legends-arceus', 'scarlet-violet']);
    for (const id of ['comet-punch', 'pay-day', 'tackle']) {
      for (const group of ['legends-arceus', 'scarlet-violet']) {
        expect(cooldown(out, id, group)).toBeUndefined();
        expect((out[id] as { history?: Record<string, Record<string, unknown>> }).history?.[group]?.plusMove).toBeUndefined();
      }
    }
  });
});
