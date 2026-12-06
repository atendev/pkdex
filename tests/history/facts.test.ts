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
  expect(checkFacts(data, parsed.filter(f => f.kind !== 'evolution'))).toEqual([]);
});

test('the shipped evolution facts are the five cases of spec 63', () => {
  const evolution = FactsSchema.parse(facts).filter(f => f.kind === 'evolution');
  expect(evolution.map(f => `${f.id}@${f.vg}`)).toEqual([
    'feebas>milotic@omega-ruby-alpha-sapphire', 'feebas>milotic@brilliant-diamond-shining-pearl', 'eevee>leafeon@sword-shield', 'pikachu>raichu-alola@scarlet-violet', 'pikachu>raichu@champions',
  ]);
});

const method = (event: string, recordedIn: string[], isDefault = false) => ({ event, conditions: [], recordedIn, isDefault });
const evolutionData = (over: { absentIn?: string[]; mechanic?: string; present?: string[] } = {}) => new Map<string, unknown>([
  ['evolutions', {
    feebas: { id: 'feebas', species: ['feebas', 'milotic'], evolutions: [{ from: { forme: 'feebas' }, to: { forme: 'milotic' }, absentIn: over.absentIn ?? [], methods: [method('level-up', ['ruby-sapphire']), method('trade', ['black-white'], true)] }] },
  }],
  ['versionGroups', { 'ruby-sapphire': { id: 'ruby-sapphire', mechanics: { evolution: over.mechanic ?? 'present' } }, 'black-white': { id: 'black-white', mechanics: { evolution: 'present' } } }],
  ['presence', { 'ruby-sapphire': { formes: { present: over.present ?? ['feebas', 'milotic'] } }, 'black-white': { formes: { present: ['feebas', 'milotic'] } } }],
]);
const edge = (over: Partial<HistoryFact> = {}): HistoryFact => ({ kind: 'evolution', id: 'feebas>milotic', vg: 'ruby-sapphire', path: 'status', expected: 'present', cite: 'Bulbapedia, Feebas', ...over });

test('an evolution fact reads the edge status and the recorded methods in one group', () => {
  const data = evolutionData();
  expect(checkFacts(data, [edge()])).toEqual([]);
  expect(checkFacts(data, [edge({ path: 'recorded', expected: ['level-up'] })])).toEqual([]);
  expect(checkFacts(data, [edge({ vg: 'black-white', path: 'methods', expected: [{ event: 'level-up', recorded: false, isDefault: false }, { event: 'trade', recorded: true, isDefault: true }] })])).toEqual([]);
});

test('an evolution fact follows the mechanic, forme presence and absentIn, in that order', () => {
  expect(checkFacts(evolutionData({ mechanic: 'not-in-sources' }), [edge({ expected: 'unknown' })])).toEqual([]);
  expect(checkFacts(evolutionData({ mechanic: 'absent' }), [edge({ expected: 'absent' })])).toEqual([]);
  expect(checkFacts(evolutionData({ present: ['feebas'] }), [edge({ expected: 'absent' })])).toEqual([]);
  expect(checkFacts(evolutionData({ absentIn: ['ruby-sapphire'] }), [edge({ expected: 'absent' })])).toEqual([]);
  expect(checkFacts(evolutionData({ absentIn: ['ruby-sapphire'] }), [edge()])[0]!.message).toContain('expected "present", the build gives "absent"');
});

test('an evolution fact fails for a missing edge, a snapshot read, a bad ID or an unknown group', () => {
  const data = evolutionData();
  expect(checkFacts(data, [edge({ id: 'feebas>nope' })])[0]!.message).toContain('missing from the build');
  expect(checkFacts(data, [edge({ vg: '' })])[0]!.message).toContain('needs a version group');
  expect(checkFacts(data, [edge({ id: 'feebas' })])[0]!.message).toContain('<from>><to>');
  expect(checkFacts(data, [edge({ vg: 'gold-silver' })])[0]!.message).toContain('not a version group');
  expect(checkFacts(data, [edge({ path: 'methods.5.recorded' })])[0]!.message).toContain('the build gives nothing');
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
