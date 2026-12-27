import { settled } from './fixture';
import { expect, test } from 'bun:test';
import { marker } from '../../scripts/history/markers';
import { buildTypeHistory, typePresentAt } from '../../scripts/history/typeOverlays';

const type = (id: string, introducedIn: number, damageTaken: Record<string, number>, lastGeneration?: number) =>
  ({ id, name: id, introducedIn, ...(lastGeneration ? { lastGeneration } : {}), damageTaken }) as never;
const groups = { 'red-blue': { generation: 1 }, 'gold-silver': { generation: 2 }, 'scarlet-violet': { generation: 9 } };

test('typePresentAt reads introducedIn and lastGeneration', () => {
  expect(typePresentAt({ introducedIn: 2, lastGeneration: 4 }, 3)).toBe(true);
  expect(typePresentAt({ introducedIn: 2, lastGeneration: 4 }, 5)).toBe(false);
  expect(typePresentAt({ introducedIn: 2 }, 1)).toBe(false);
});

test('buildTypeHistory writes the whole chart of a group that differs, keyed by the attacking types present', () => {
  const types = { fire: type('fire', 1, { fire: 0.5, steel: 0.5 }), steel: type('steel', 2, { fire: 2, steel: 0.5 }), stellar: type('stellar', 9, { fire: 1, steel: 1 }) };
  const values = { fire: { 'red-blue': { 'damageTaken.fire': 0.5 }, 'gold-silver': { 'damageTaken.fire': 0.5, 'damageTaken.steel': 0.5 } }, steel: { 'gold-silver': { 'damageTaken.fire': 2, 'damageTaken.steel': 0.5 } } };
  const built = buildTypeHistory(types, settled(values), groups) as Record<string, { history?: Record<string, { damageTaken: Record<string, unknown> }> }>;
  // Fire in red-blue: no Steel yet, so the chart has one key and differs from the snapshot's two.
  expect(built.fire!.history).toEqual({ 'red-blue': { damageTaken: { fire: 0.5 } } });
  // Fire in gold-silver equals the snapshot, steel in gold-silver equals it too, so neither writes an overlay.
  expect(built.steel!.history).toBeUndefined();
  expect(Object.keys(built.fire!.history!['red-blue']!.damageTaken)).not.toContain('stellar');
});

test('buildTypeHistory writes a no-source marker for a key no source supplies and never keys on ??? or Stellar', () => {
  const types = { fire: type('fire', 1, { fire: 0.5, unknown: 1 }), unknown: type('unknown', 2, { fire: 1 }, 4), stellar: type('stellar', 9, { fire: 1 }) };
  const values = { fire: { 'gold-silver': { 'damageTaken.fire': 0.5 } } };
  const built = buildTypeHistory(types, settled(values), groups) as Record<string, { history?: Record<string, { damageTaken: Record<string, unknown> }> }>;
  expect(built.fire!.history!['gold-silver']!.damageTaken).toEqual({ fire: 0.5 });
  const missing = buildTypeHistory({ fire: type('fire', 1, { fire: 0.5 }), water: type('water', 1, { fire: 2, water: 0.5 }) }, settled({ water: { 'red-blue': { 'damageTaken.fire': 2 } } }), groups) as Record<string, { history?: Record<string, { damageTaken: Record<string, unknown> }> }>;
  expect(missing.water!.history!['red-blue']!.damageTaken).toEqual({ fire: 2, water: marker('no-source') });
});
