import { describe, expect, test } from 'bun:test';
import { MoveTargets, TargetTableSchema } from '../../scripts/history/targets';
import table from '../../tables/pokeapi-move-targets.json';

const rows = [{ pokeapi: 'selected-pokemon', pkmn: 'normal', covers: ['any'], source: 's' }];

describe('PokeAPI move targets', () => {
  test('reads a covered value as the one @pkmn holds, and any other as the mapped one', () => {
    const targets = new MoveTargets(rows);
    expect(targets.read('selected-pokemon', 'any')).toBe('any');
    expect(targets.read('selected-pokemon', 'self')).toBe('normal');
    expect(targets.findings()).toEqual([]);
  });

  test('fails an unmapped target and a value no move reaches', () => {
    const targets = new MoveTargets(rows);
    expect(targets.read('user', 'self')).toBeUndefined();
    targets.read('selected-pokemon', 'normal');
    expect(targets.findings().map(f => f.check)).toEqual(['history:move-target', 'history:move-target-stale']);
  });

  test('keeps a side target apart from the user and allies, which PokeAPI can tell apart', () => {
    const targets = new MoveTargets(TargetTableSchema.parse(table).entries);
    expect(targets.read('user-and-allies', 'allySide')).toBe('allies');
    expect(targets.read('user-and-allies', 'allyTeam')).toBe('allyTeam');
  });
});
