import { describe, expect, test } from 'bun:test';
import { validate } from '../../scripts/checks/gate';
import { checkHistoryKeys } from '../../scripts/checks/history';

const data = new Map<string, unknown>([
  ['versionGroups', [{ id: 'red-blue' }]],
  ['moves', [{ id: 'tackle', history: { 'red-blue': {}, 'red-green-blue': {} } }]],
]);

test('history:keys fails a history key that is no version group, alone and through the gate', () => {
  const message = 'moves "tackle": history key "red-green-blue" is not a version group';
  expect(checkHistoryKeys(data).map(f => f.message)).toEqual([message]);
  const { findings } = validate({ data, outputFiles: {}, fetched: { paged: {} } as never, exceptions: [] });
  expect(findings).toContainEqual({ severity: 'error', check: 'history:keys', message });
});

import { checkHistory, checkHistoryTags, checkOverlays, loadRecordTypes, markerPlaces, runViewHooks, VIEW_HOOKS, type ViewHook } from '../../scripts/checks/history';
import type { InterfaceDoc } from '../../scripts/docs/records';
import { marker } from '../../scripts/history/markers';

const field = (name: string, type: string, extra: { history?: boolean; mechanic?: string } = {}) => ({ name, optional: false, type, summary: 's', sources: ['pkmn'], crosschecks: [], ...extra });
const records = (...fields: ReturnType<typeof field>[]): Map<string, InterfaceDoc> => new Map([
  ['Move', { name: 'Move', extends: [], fields }], ['Item', { name: 'Item', extends: [], fields }], ['PokemonType', { name: 'PokemonType', extends: [], fields }],
]);
const gate = (data: Map<string, unknown>) => validate({ data, outputFiles: {}, fetched: { paged: {} } as never, exceptions: [] }).findings.map(f => `${f.check}: ${f.message}`);

describe('history tags and marker places', () => {
  test('markerPlaces reads whole-field and nested places from the declared type', () => {
    expect(markerPlaces('number')).toEqual({ whole: false, keys: new Set() });
    expect(markerPlaces('number | Missing')).toEqual({ whole: true, keys: new Set() });
    expect(markerPlaces('Record<TypeId, number | Missing>')).toEqual({ whole: false, keys: new Set(['*']) });
    expect(markerPlaces('{ 0: string; H?: string | Missing }')).toEqual({ whole: false, keys: new Set(['H']) });
  });

  test('the record types carry a @mechanic tag that matches the 017 table on every history field', () => {
    expect(checkHistoryTags(loadRecordTypes())).toEqual([]);
    expect(loadRecordTypes().get('PokemonType')!.fields.find(f => f.name === 'damageTaken')).toMatchObject({ history: true, mechanic: 'presence:type keys' });
  });

  test('history:tags fails a history field with no @mechanic, a wrong tag and a tag with no table row', () => {
    const messages = checkHistoryTags(records(field('power', 'number', { history: true }), field('pp', 'number', { history: true, mechanic: 'breeding field' }), field('nope', 'number', { history: true, mechanic: 'none' })), { 'Move.power': 'none', 'Move.pp': 'none' }).map(f => f.message);
    expect(messages).toContain('Move.power is a history field and lacks the @mechanic tag');
    expect(messages).toContain('Move.pp carries @mechanic "breeding field", and the 017 table says "none"');
    expect(messages).toContain('Move.nope is a history field with no row in the 017 mapping table');
  });
});

describe('overlay checks', () => {
  const groups = [{ id: 'red-blue', generation: 1 }, { id: 'gold-silver', generation: 2 }, { id: 'ruby-sapphire', generation: 3 }];
  const rec = records(field('power', 'number', { history: true, mechanic: 'none' }), field('type', 'string', { history: true, mechanic: 'presence:type values' }), field('damageTaken', 'Record<TypeId, number | Missing>', { history: true, mechanic: 'presence:type keys' }), field('fling', 'number', { history: true, mechanic: 'presence:move field' }), field('plain', 'number'));
  const base = (move: Record<string, unknown>, extra: Record<string, unknown> = {}) => new Map<string, unknown>([['versionGroups', groups], ['moves', [{ id: 'tackle', power: 40, type: 'normal', plain: 1, ...move }]], ...Object.entries(extra)]);
  const messages = (data: Map<string, unknown>, r = rec) => checkOverlays({ data, records: r }).map(f => `${f.check}: ${f.message}`);

  test('history:canonical fails an overlay value equal to the snapshot, an empty overlay and an empty history', () => {
    expect(messages(base({ history: { 'red-blue': { power: 40 }, 'gold-silver': {} } }))).toEqual([
      'history:canonical: moves "tackle" in red-blue: power equals the snapshot value, so the overlay must omit it',
      'history:canonical: moves "tackle" in gold-silver: an empty overlay must be omitted',
    ]);
    expect(messages(base({ history: {} }))).toEqual(['history:canonical: moves "tackle": an empty history must be omitted']);
  });

  test('history:canonical counts a marker equal to the snapshot marker, note included', () => {
    expect(messages(base({ power: marker('no-source'), history: { 'red-blue': { power: marker('no-source') }, 'gold-silver': { power: marker('did-not-exist') } } }))).toEqual([
      'history:canonical: moves "tackle" in red-blue: power equals the snapshot value, so the overlay must omit it',
    ]);
  });

  test('history:order fails history keys and overlay fields out of order', () => {
    expect(messages(base({ history: { 'gold-silver': { power: 10 }, 'red-blue': { power: 20 } } }))).toEqual(['history:order: moves "tackle": history keys are not in version-groups.json order']);
    expect(messages(base({ history: { 'red-blue': { type: 'fire', power: 20 } } }, { types: [{ id: 'fire', introducedIn: 1 }] }))).toEqual(['history:order: moves "tackle" in red-blue: overlay fields are not in record order']);
  });

  test('history:overlay-reference fails a named type that does not exist', () => {
    expect(messages(base({ history: { 'red-blue': { type: 'fire' } } }))).toEqual(['history:overlay-reference: moves "tackle" in red-blue names type "fire", which does not exist']);
  });

  test('history:tags fails an overlay field with no @history tag', () => {
    expect(messages(base({ history: { 'red-blue': { plain: 2 } } }))).toEqual(['history:tags: moves "tackle" in red-blue: overlay field plain lacks the @history tag']);
  });

  test('history:overlay-reference fails an overlay of an absent entity and an absent named type, and a conflict entry excuses it', () => {
    const types = [{ id: 'normal', introducedIn: 1 }, { id: 'steel', introducedIn: 2 }];
    expect(messages(base({ history: { 'red-blue': { type: 'steel' } } }, { types }))).toEqual(['history:overlay-reference: moves "tackle" in red-blue names type "steel", which is absent there']);
    const presence = { 'red-blue': { moves: { present: ['pound'] } } };
    expect(messages(base({ history: { 'red-blue': { power: 10 } } }, { presence }))).toEqual(['history:overlay-reference: moves "tackle" has an overlay in red-blue, where it is absent']);
    expect(messages(base({ history: { 'red-blue': { power: 10 } } }, { presence: { 'red-blue': { moves: { present: ['pound'], unknown: ['tackle'] } } } }))).toEqual([]);
    const typesData = base({}, { types: [{ id: 'dark', introducedIn: 2, history: { 'red-blue': { damageTaken: { normal: 2 } } } }, { id: 'normal', introducedIn: 1 }] });
    expect(messages(typesData)).toEqual(['history:overlay-reference: types "dark" has an overlay in red-blue, where it is absent']);
  });

  test('history:governor fails an unknown governing move', () => {
    const items = [{ id: 'oran-berry', fling: 10 }];
    const data = base({}, { items, presence: { 'gold-silver': { moves: { present: [], unknown: ['fling'] } } } });
    expect(messages(data)).toEqual(['history:governor: Item.fling is governed by fling, which is unknown in gold-silver']);
  });

  test('history:order fails roster IDs not sorted by code point', () => {
    expect(messages(base({}, { presence: { 'red-blue': { moves: { present: ['b', 'a'] } } } }))).toEqual(['history:order: presence red-blue moves.present is not sorted by code point']);
  });

  test('the marker hook fails a marker where the type lists no Missing, in the snapshot and in a view, and the real gate reports it', () => {
    const data = base({ plain: marker('no-source'), history: { 'red-blue': { power: marker('no-source'), damageTaken: { normal: marker('no-source') } } } });
    const found = runViewHooks(data, VIEW_HOOKS, { records: rec }).map(f => f.message);
    expect(found).toContain('moves "tackle": a missing marker sits at plain, and the type does not list Missing there');
    expect(found).toContain('moves "tackle" in red-blue: a missing marker sits at power, and the type does not list Missing there');
    expect(found.some(m => m.includes('damageTaken'))).toBe(false);
    expect(checkHistory(data, undefined, rec).some(f => f.check === 'history:markers')).toBe(true);
    expect(gate(new Map<string, unknown>([['moves', [{ id: 'tackle', history: { 'red-blue': { power: marker('no-source') } } }]], ['versionGroups', groups]])).some(m => m.startsWith('history:markers'))).toBe(true);
  });

  test('a hook that declares neither scope fails, and a snapshot-only hook skips the groups', () => {
    const calls: (string | null)[] = [];
    const neither: ViewHook = { id: 'x', scope: undefined, run: () => [] };
    const snap: ViewHook = { id: 'y', scope: 'snapshot-only', run: v => { calls.push(v.vg); return []; } };
    const data = base({ history: { 'red-blue': { power: 10 } } });
    expect(runViewHooks(data, [neither, snap], { records: rec }).map(f => f.message)).toEqual(['hook x declares neither snapshot-only nor per-view']);
    expect(calls).toEqual([null]);
  });
});

import { historyCounts } from '../../scripts/checks/history';
import { checkShrink } from '../../scripts/checks/gate';

test('history.<kind> counts overlays per kind, and a drop fails the shrink check', () => {
  const data = new Map<string, unknown>([['types', [{ id: 'fire', history: { 'red-blue': {}, 'gold-silver': {} } }, { id: 'water' }]], ['moves', [{ id: 'tackle' }]]]);
  expect(historyCounts(data)).toEqual({ 'history.type': 2 });
  const previous = { entities: { 'history.type': 3 } } as never;
  expect(checkShrink(previous, historyCounts(data), false, undefined).map(f => f.message)).toEqual(['history.type shrank from 3 to 2 (-1) and no shrink-acceptance entry "history.type:-1" covers it']);
});
