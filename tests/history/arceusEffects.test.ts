import { describe, expect, test } from 'bun:test';
import { agreeReadings, effectValue, readEffect } from '../../scripts/history/arceusEffects';
import { extractArceusMoves } from '../../scripts/history/bulbapediaSource';
import { arceusReadings } from '../../scripts/history/settleMoves';
import { buildMoves as buildMoveHistory } from './fixture';
import { parseAttackEffects } from '../../scripts/history/serebiiSource';
import { checkConflictEntries, checkConflicts } from '../../scripts/history/conflicts';
import { marker } from '../../scripts/history/markers';
import { ExceptionSet } from '../../scripts/pipeline/exceptions';
import { bulbapediaOf } from './bulbapediaOf';

const read = (text: string) => readEffect(text, 'x');

describe('readEffect', () => {
  test('names frostbite, drowsy and the other statuses of a may-also sentence', () => {
    expect(read('A punch. This may also leave the target with frostbite.').statuses).toEqual(['frostbite']);
    expect(read('A beam. This may also leave the target with a burn, paralysis, or frostbite.').statuses).toEqual(['burn', 'frostbite', 'paralysis']);
    expect(read('A cloud. This may also leave the target poisoned, paralyzed, or drowsy.').statuses).toEqual(['drowsy', 'paralysis', 'poison']);
    expect(read('A sting. This may also poison the target.').statuses).toEqual(['poison']);
  });

  test('knows an effect without a number only as present', () => {
    expect(read('A hit. This also damages the user and raises the user\'s action speed.')).toMatchObject({ read: true, fields: ['recoil', 'statChanges'] });
    expect(read('A drain. Some of the damage dealt to the target is absorbed by the user to restore their own HP.').fields).toEqual(['drain', 'heal']);
    expect(read('A rest. This move restores the user\'s HP.').fields).toEqual(['drain', 'heal']);
    expect(read('A hit. This may also lower the target\'s defensive stats.')).toMatchObject({ statuses: [], fields: ['statChanges'] });
  });

  test('keeps a status and a stat change named in one sentence, and reads a one-hit knock out from the flavour sentence', () => {
    expect(read('A hit. This may lower the target\'s speed or leave the target with a burn.')).toMatchObject({ statuses: ['burn'], fields: ['statChanges'] });
    expect(read('A crush that knocks out the target in one hit.').fields).toEqual(['ohko']);
  });

  test('reads sentences that name no field and leaves a sentence it does not know unread', () => {
    expect(read('A blade. This attack never misses.')).toMatchObject({ read: true, statuses: [], fields: [] });
    expect(read('A blade. This move\'s power is doubled if the target has a status condition.').read).toBe(true);
    expect(read('A hit. This move\'s additional effects depend on the user\'s form.').read).toBe(false);
  });
});

describe('effectValue', () => {
  const burn = read('A hit. This may also leave the target with a burn.');
  test('a damaging move with no named effect has none, a status move stays unknown', () => {
    const plain = read('A hit. This attack never misses.');
    expect(effectValue(plain, 'physical', 'drain')).toEqual({ has: true });
    expect(effectValue(plain, 'status', 'drain')).toEqual({ has: false });
    expect(effectValue(burn, 'physical', 'ailments')).toEqual({ has: true, value: [{ status: 'burn', target: 'target' }] });
    expect(effectValue(read('A hit. This also damages the user.'), 'physical', 'recoil')).toEqual({ has: false });
    expect(effectValue(read('A hit. This move\'s additional effects depend on the user\'s form.'), 'physical', 'ailments')).toEqual({ has: false });
  });
  test('two readings that differ give no reading', () => {
    expect(agreeReadings(burn, read('A hit. This may also leave the target with paralysis.'))).toMatchObject({ reading: undefined, conflict: true });
    expect(agreeReadings(burn, undefined)).toMatchObject({ reading: undefined, conflict: false });
    const unread = read('A hit. This move\'s additional effects depend on the user\'s form.');
    expect(agreeReadings(unread, unread)).toMatchObject({ reading: undefined, conflict: false });
    expect(agreeReadings(undefined, burn)).toMatchObject({ reading: undefined, conflict: false });
  });
});

const row = (name: string, text: string) => `<tr><td class="fooinfo">\n<a href="/attackdex-swsh/${name}.shtml">${name}</a>\n</td><td class="cen">20</td><td class="fooinfo">\n ${text}\n</td></tr>`;

describe('the pages', () => {
  test('Serebii reads the description cell of each row', () => {
    const rows = parseAttackEffects(`${row('icepunch', 'A punch. This may also leave the target with frostbite.')}${row('tackle', 'A hit.')}`, 't');
    expect(rows.map(r => [r.key, r.statuses])).toEqual([['icepunch', ['frostbite']], ['tackle', []]]);
  });

  test('Bulbapedia reads the description cell and returns no prose', () => {
    const one = (n: string, d: string) => `\n|-style='background:#fff;'\n| 7\n| {{m|${n}}}\n{{typetable|Ice}}\n{{statustable|Physical}}\n| 10\n| 75\n| 60\n| 90\n| 100%\n| 100%\n| ${d}`;
    const wikitext = Array.from({ length: 100 }, (_, i) => one(`Move ${i}`, 'A [[punch]]. This may also leave the target with frostbite.')).join('');
    const out = extractArceusMoves(wikitext, 't');
    expect(out).toHaveLength(100);
    expect(out[0]).toEqual({ key: 'move0', read: true, statuses: ['frostbite'], fields: [], power: [75, 60, 90], accuracy: [100, 100], may: true });
  });
});

describe('the Legends: Arceus overlay', () => {
  const move = (category: string) => ({ id: 'ice-punch', name: 'Ice Punch', num: 8, type: 'ice', category, accuracy: 100, pp: 15, priority: 0, target: 'normal', flags: [], ailments: [{ status: 'freeze', target: 'target', chance: 10 }], recoil: [1, 4] });
  const serebii = (reading?: unknown) => ({ data: { arceus: { effects: reading ? [reading] : [] } }, arceus: () => ({ power: 75, accuracy: 100 }), arceusCrit: () => undefined, styleRow: () => undefined, effectRow: () => undefined }) as never;
  const run = (category: string, readings: { s?: unknown; b?: unknown }) => buildMoveHistory({
    moves: { 'ice-punch': move(category) as never }, groups: ['legends-arceus'], rosters: {}, resolved: undefined, effects: () => ({ flags: [] }), redacted: () => false,
    serebii: serebii(readings.s),
    bulbapedia: readings.b ? bulbapediaOf({ 'legends-arceus-moves': [readings.b] }) : undefined,
  })['ice-punch']!.history?.['legends-arceus'] as Record<string, unknown> | undefined;

  const frost = { key: 'icepunch', read: true, statuses: ['frostbite'], fields: [], power: [75, 60, 90], accuracy: [100, 100] };
  test('fills ailments from agreeing sources and marks the fields it cannot read', () => {
    const o = run('physical', { s: frost, b: frost })!;
    expect(o.ailments).toEqual([{ status: 'frostbite', target: 'target' }]);
    expect(o.recoil).toEqual(marker('none-in-this-game'));
    expect(o.drain).toBeUndefined();
  });
  test('a disagreement or an unread move stays no-source', () => {
    expect(run('physical', { s: frost, b: { ...frost, statuses: ['burn'] } })!.ailments).toEqual(marker('no-source'));
    expect(run('physical', { s: { ...frost, read: false } })!.ailments).toEqual(marker('no-source'));
    expect(run('physical', {})!.ailments).toEqual(marker('no-source'));
    expect(run('physical', { b: frost })!.ailments).toEqual(marker('no-source'));
  });
  test('a Serebii row that does not match the shipped type or category gives no effect', () => {
    const mismatched = { data: { arceus: { effects: [frost] } }, arceus: () => undefined, arceusCrit: () => undefined, styleRow: () => undefined } as never;
    const o = buildMoveHistory({
      moves: { 'ice-punch': move('physical') as never }, groups: ['legends-arceus'], rosters: {}, resolved: undefined, effects: () => ({ flags: [] }), redacted: () => false,
      serebii: mismatched, bulbapedia: bulbapediaOf({ 'legends-arceus-moves': [frost] }),
    })['ice-punch']!.history?.['legends-arceus'] as Record<string, unknown> | undefined;
    expect(o?.ailments).toEqual(marker('no-source'));
  });
  const bulba = (...rows: unknown[]) => bulbapediaOf({ 'legends-arceus-moves': rows });

  test('arceusReadings gives one comparison for each move whose two readings differ', () => {
    const { byId, comparisons } = arceusReadings(serebii(frost), bulba({ ...frost, statuses: ['burn'] }), ['ice-punch']);
    expect(byId.size).toBe(0);
    expect(comparisons).toEqual([{
      kind: 'move', id: 'ice-punch', fieldPath: 'effects', versionGroup: 'legends-arceus',
      a: { source: 'serebii', value: { read: true, statuses: ['frostbite'], fields: [] } },
      b: { source: 'bulbapedia', value: { read: true, statuses: ['burn'], fields: [] } },
    }]);
  });

  test('a move one source reads and the other cannot is a comparison, two unread or one source alone are not', () => {
    expect(arceusReadings(serebii(frost), bulba({ ...frost, read: false }), ['ice-punch']).comparisons).toHaveLength(1);
    expect(arceusReadings(serebii({ ...frost, read: false }), bulba({ ...frost, read: false, statuses: [] }), ['ice-punch']).comparisons).toEqual([]);
    expect(arceusReadings(serebii(frost), bulba(), ['ice-punch']).comparisons).toEqual([]);
    expect(arceusReadings(serebii(), bulba(frost), ['ice-punch']).comparisons).toEqual([]);
    expect(arceusReadings(serebii(frost), bulba(frost), ['ice-punch'])).toMatchObject({ comparisons: [] });
  });

  describe('the build check', () => {
    const differ = () => arceusReadings(serebii(frost), bulba({ ...frost, statuses: ['burn'] }), ['ice-punch']).comparisons;
    const entry = { key: 'move:ice-punch:effects:legends-arceus', reason: 'The two sites read the sentence differently.', added: '2026-12-16' };
    const groups = new Set(['legends-arceus']);

    test('fails on a disagreement and names the key and both readings', () => {
      const findings = checkConflicts(differ(), new ExceptionSet('history-conflicts', []));
      expect(findings).toHaveLength(1);
      expect(findings[0]).toMatchObject({ severity: 'error', check: 'history:conflict' });
      expect(findings[0]!.message).toContain('move:ice-punch:effects:legends-arceus');
      expect(findings[0]!.message).toContain('"frostbite"');
      expect(findings[0]!.message).toContain('"burn"');
    });

    test('passes where history-conflicts.json records the key, and the entry is then used', () => {
      const set = new ExceptionSet('history-conflicts', [entry]);
      expect(checkConflicts(differ(), set)).toEqual([]);
      expect(set.stale()).toEqual([]);
      expect(checkConflictEntries(set, groups)).toEqual([]);
    });

    test('an entry for a move that no longer disagrees is stale', () => {
      const set = new ExceptionSet('history-conflicts', [entry]);
      expect(checkConflicts([], set)).toEqual([]);
      expect(set.stale()).toHaveLength(1);
    });

    test('agreeing readings give no finding', () => {
      expect(checkConflicts(arceusReadings(serebii(frost), bulba(frost), ['ice-punch']).comparisons, new ExceptionSet('history-conflicts', []))).toEqual([]);
    });
  });
});
