import { describe, expect, test } from 'bun:test';
import { applyOverlay as apply, isMissing, type History } from '../../src/exports';

const applyOverlay = (record: { id?: string; history?: History }, versionGroup: string): Record<string, unknown> => apply(record, versionGroup);

const marker = { missing: 'did-not-exist', note: 'The mechanic did not exist.' } as const;

describe('isMissing', () => {
  test('recognises each code', () => {
    for (const code of ['no-source', 'did-not-exist', 'none-in-this-game'] as const) expect(isMissing({ missing: code, note: 'x' })).toBe(true);
  });
  test('rejects look-alikes', () => {
    for (const value of [null, undefined, 0, '', [], {}, { missing: 'gone', note: 'x' }, { missing: 'no-source' }, { missing: 'no-source', note: 1 }, { missing: 'no-source', note: 'x', extra: 1 }]) {
      expect(isMissing(value)).toBe(false);
    }
  });
});

describe('applyOverlay', () => {
  const record = { id: 'ghost', name: 'Ghost', damageTaken: { normal: 0, fighting: 0 }, history: { 'red-blue': { damageTaken: { normal: 1 } }, 'gold-silver': { name: marker } } };

  test('lays the overlay over the snapshot and removes history', () => {
    expect(applyOverlay(record, 'red-blue')).toEqual({ id: 'ghost', name: 'Ghost', damageTaken: { normal: 1 } });
  });
  test('an overlay value replaces the whole value, a marker included', () => {
    expect(applyOverlay(record, 'gold-silver').name).toEqual(marker);
  });
  test('a group with no overlay gives the snapshot', () => {
    expect(applyOverlay(record, 'scarlet-violet')).toEqual({ id: 'ghost', name: 'Ghost', damageTaken: { normal: 0, fighting: 0 } });
  });
  test('a prototype key is not a version group', () => {
    expect(applyOverlay(record, 'constructor')).toEqual({ id: 'ghost', name: 'Ghost', damageTaken: { normal: 0, fighting: 0 } });
  });
  test('an overlay may add a field and the input is not changed', () => {
    const before = structuredClone(record);
    const view = applyOverlay({ id: 'x', history: { a: { extra: 1 } } }, 'a');
    expect(view).toEqual({ id: 'x', extra: 1 });
    applyOverlay(record, 'red-blue');
    expect(record).toEqual(before);
  });
});
