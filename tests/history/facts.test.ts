import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import golden from '../golden/types.json';
import facts from '../golden/history-facts.json';
import { checkFacts, checkHistoryFacts, FactsSchema, type HistoryFact } from '../../scripts/checks/historyFacts';

const data = new Map<string, unknown>([['types', golden]]);
const fact = (over: Partial<HistoryFact> = {}): HistoryFact => ({ kind: 'type', id: 'steel', vg: 'gold-silver', path: 'damageTaken.dark', expected: 0.5, cite: 'Bulbapedia, Steel (type)', ...over });
const dirWith = (content: string) => {
  const dir = mkdtempSync(join(tmpdir(), 'facts-'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'history-facts.json'), content);
  return dir;
};

test('the shipped facts parse, cite a source and hold against the golden types', () => {
  const parsed = FactsSchema.parse(facts);
  expect(parsed.length).toBeGreaterThan(0);
  expect(checkFacts(data, parsed)).toEqual([]);
});

test('a fact reads the snapshot when vg is empty and the overlay when it is a group', () => {
  expect(checkFacts(data, [fact({ vg: '', expected: 1 })])).toEqual([]);
  expect(checkFacts(data, [fact({ vg: 'heartgold-soulsilver', path: 'damageTaken.ghost', expected: 0.5 })])).toEqual([]);
});

test('a fact that no longer holds fails with history:facts', () => {
  const found = checkFacts(data, [fact({ expected: 2 })]);
  expect(found).toHaveLength(1);
  expect(found[0]).toMatchObject({ severity: 'error', check: 'history:facts' });
  expect(found[0]!.message).toContain('expected 2');
});

test('a missing record, an unknown kind and an absent path fail', () => {
  expect(checkFacts(data, [fact({ id: 'nope' })])[0]!.message).toContain('missing from the build');
  expect(checkFacts(data, [fact({ kind: 'planet' })])[0]!.message).toContain('unknown kind');
  expect(checkFacts(data, [fact({ path: 'damageTaken.shadow' })])[0]!.message).toContain('the build gives nothing');
});

test('a vg that is not a version group fails when the build lists them, and a prototype key is not a record', () => {
  const withGroups = new Map<string, unknown>([...data, ['versionGroups', [{ id: 'gold-silver' }]]]);
  expect(checkFacts(withGroups, [fact({ vg: 'gold-sliver' })])[0]!.message).toContain('is not a version group');
  expect(checkFacts(withGroups, [fact()])).toEqual([]);
  expect(checkFacts(data, [fact({ id: 'toString' })])[0]!.message).toContain('missing from the build');
  expect(checkFacts(new Map<string, unknown>([['types', null]]), [fact()])[0]!.message).toContain('missing from the build');
});

test('an empty cite, a missing field or unreadable JSON is reported', () => {
  expect(checkHistoryFacts(data, dirWith(JSON.stringify([fact({ cite: '  ' })])))[0]!.message).toContain('cite');
  expect(checkHistoryFacts(data, dirWith(JSON.stringify([{ kind: 'type', id: 'steel', vg: '', path: 'a' }])))).not.toEqual([]);
  expect(checkHistoryFacts(data, dirWith('{not json'))[0]!.message).toContain('not valid JSON');
});

test('a directory without the file is skipped', () => {
  expect(checkHistoryFacts(data, mkdtempSync(join(tmpdir(), 'facts-')))).toEqual([]);
});
