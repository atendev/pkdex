import { describe, expect, test } from 'bun:test';
import { GranularityRecord } from '../../scripts/history/granularity';
import { PATCH_STATE_MODS } from '../../scripts/history/groups';
import { PKMN_MODS } from '../../scripts/history/mods';
import { resolveValue } from '../../scripts/history/resolve';

const place = { kind: 'move' as const, id: 'hypnosis', fieldPath: 'accuracy', versionGroup: 'diamond-pearl', base: 60 };

describe('resolveValue', () => {
  test('applies the base, then the difference, then the mod', () => {
    const record = new GranularityRecord();
    expect(resolveValue(place, record).value).toBe(60);
    expect(record.of('move.accuracy', 'diamond-pearl')).toBe('generation');
    expect(resolveValue({ ...place, difference: { value: 70 } }, record).value).toBe(70);
    expect(record.of('move.accuracy', 'diamond-pearl')).toBe('version-group');
    expect(resolveValue({ ...place, difference: { value: 70 }, mod: { source: 'gen3rs', value: 70 } }, record)).toEqual({ value: 70 });
  });

  test('swaps the base for the override, then the difference and the mod still apply', () => {
    const record = new GranularityRecord();
    expect(resolveValue({ ...place, override: { value: 55 } }, record).value).toBe(55);
    expect(record.of('move.accuracy', 'diamond-pearl')).toBe('generation');
    expect(resolveValue({ ...place, override: { value: 55 }, difference: { value: 70 } }, record).value).toBe(70);
    expect(resolveValue({ ...place, override: { value: 55 }, mod: { source: 'gen3rs', value: 80 } }, record).value).toBe(80);
  });

  test('reports a mod that disagrees with the difference, and the mod wins', () => {
    const result = resolveValue({ ...place, difference: { value: 70 }, mod: { source: 'gen3rs', value: 80 } }, new GranularityRecord());
    expect(result.value).toBe(80);
    expect(result.comparison).toMatchObject({ id: 'hypnosis', a: { source: 'gen3rs', value: 80 }, b: { source: 'pokeapi', value: 70 } });
  });
});

test('every listed mod loads, and none is a patch state', () => {
  for (const { id, data } of Object.values(PKMN_MODS)) {
    expect(PATCH_STATE_MODS as readonly string[]).not.toContain(id);
    expect(Object.keys(data)).not.toEqual([]);
  }
  expect(PKMN_MODS['lets-go-pikachu-lets-go-eevee']!.data.Moves).toBeDefined();
});
