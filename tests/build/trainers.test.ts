import { describe, expect, test } from 'bun:test';
import { numberBattles, trainerFiles, type UnnumberedBattle } from '../../scripts/build/trainers';
import { MAX_FILE_BYTES } from '../../scripts/pipeline/layout';
import type { TrainerBattleIndexRow } from '../../src/records';

const group = (game: string) => (game === 'black' || game === 'white' ? 'black-white' : 'black-2-white-2');

const grunt = (forme: string, extra: Partial<UnnumberedBattle> = {}): UnnumberedBattle => ({
  games: ['black'], location: 'unova-route-9', trainers: [{ class: 'team-plasma-grunt', teams: [{ members: [{ forme }] }] }], ...extra,
});

describe('trainer battle IDs', () => {
  test('name the place, then each person, and number identical ones', () => {
    const two: UnnumberedBattle = { games: ['black'], trainers: [{ class: 'twins', name: 'Amy & Liv', teams: [] }, { name: 'N', teams: [] }] };
    const { battles } = numberBattles([grunt('patrat'), grunt('lillipup'), two, { ...two, facility: 'battle-subway' }], {}, group);
    expect(battles.map(b => b.id)).toEqual(['unova-route-9-team-plasma-grunt', 'unova-route-9-team-plasma-grunt-2', 'no-place-twins-amy-liv-n', 'battle-subway-twins-amy-liv-n']);
  });

  test('count within a version group, so one ID in two groups has no number', () => {
    const { battles, added } = numberBattles([grunt('patrat'), grunt('patrat', { games: ['black-2', 'white-2'] }), grunt('patrat', { games: ['white'] })], {}, group);
    expect(battles.map(b => b.id)).toEqual(['unova-route-9-team-plasma-grunt', 'unova-route-9-team-plasma-grunt', 'unova-route-9-team-plasma-grunt-2']);
    expect(added).toHaveLength(3);
  });

  test('a rebuild never renumbers, and a number is never used again', () => {
    const first = numberBattles([grunt('patrat'), grunt('lillipup')], {}, group);
    const second = numberBattles([grunt('purrloin'), grunt('lillipup')], first.table, group);
    expect(second.battles.map(b => b.id)).toEqual(['unova-route-9-team-plasma-grunt-3', 'unova-route-9-team-plasma-grunt-2']);
    const third = numberBattles([grunt('patrat'), grunt('lillipup'), grunt('lillipup')], second.table, group);
    expect(third.battles.map(b => b.id)).toEqual(['unova-route-9-team-plasma-grunt', 'unova-route-9-team-plasma-grunt-2', 'unova-route-9-team-plasma-grunt-4']);
  });
});

describe('the trainer files of a version group', () => {
  test('are an index and parts in ID order, none over the file limit', () => {
    const many = Array.from({ length: 6000 }, (_, i) => grunt('patrat', { area: `floor-${i}`.padEnd(200, 'x') }));
    const [index, ...parts] = trainerFiles('black-white', numberBattles(many, {}, group).battles);
    const rows = index![1] as TrainerBattleIndexRow[];
    expect(index![0]).toBe('trainers/black-white/index.json');
    expect(parts.length).toBeGreaterThan(1);
    for (const [, part] of parts) expect(Buffer.byteLength(JSON.stringify(part))).toBeLessThan(MAX_FILE_BYTES);
    expect(rows.map(r => r.id)).toEqual(rows.map(r => r.id).toSorted());
    expect(rows[0]).toEqual({ id: rows[0]!.id, games: ['black'], trainers: [{ class: 'team-plasma-grunt' }], location: 'unova-route-9', part: 1 });
  });
});
