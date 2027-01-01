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
    const data = base({ plain: marker('no-source'), history: { 'red-blue': { priority: marker('no-source'), damageTaken: { normal: marker('no-source') } } } });
    const found = runViewHooks(data, VIEW_HOOKS, { records: rec }).map(f => f.message);
    expect(found).toContain('moves "tackle": a missing marker sits at plain, and the type does not list Missing there');
    expect(found).toContain('moves "tackle" in red-blue: a missing marker sits at priority, and the type does not list Missing there');
    expect(found.some(m => m.includes('damageTaken'))).toBe(false);
    expect(checkHistory(data, undefined, rec).some(f => f.check === 'history:markers')).toBe(true);
    expect(gate(new Map<string, unknown>([['moves', [{ id: 'tackle', history: { 'red-blue': { priority: marker('no-source') } } }]], ['versionGroups', groups]])).some(m => m.startsWith('history:markers'))).toBe(true);
  });

  test('the marker hook passes an overlay-only move marker, and still fails it in the snapshot', () => {
    const markers = (move: Record<string, unknown>) => runViewHooks(base(move), VIEW_HOOKS, { records: rec }).filter(f => f.check === 'history:markers').map(f => f.message);
    expect(markers({ history: { 'red-blue': { power: marker('no-source') } } })).toEqual([]);
    expect(markers({ power: marker('no-source') })).toContain('moves "tackle": a missing marker sits at power, and the type does not list Missing there');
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

import { checkSnapshotMarkers } from '../../scripts/checks/history';
import { ExceptionSet } from '../../scripts/pipeline/exceptions';
import { NOTES } from '../../scripts/history/markers';

describe('marker places, notes and placement', () => {
  test('markerPlaces reads Missing at any depth', () => {
    expect(markerPlaces('Record<TypeId, { x: number | Missing }>')).toEqual({ whole: false, keys: new Set(['*.x']) });
    expect(markerPlaces('{ a: { b: number | Missing; c: string } }')).toEqual({ whole: false, keys: new Set(['a.b']) });
    expect(markerPlaces('(string | Missing)[]')).toEqual({ whole: false, keys: new Set(['*']) });
    expect(markerPlaces('Missing | { 0: string }')).toEqual({ whole: true, keys: new Set() });
    expect(markerPlaces("{ '0': string; '1'?: string | Missing; H?: string | Missing }")).toEqual({ whole: false, keys: new Set(['1', 'H']) });
    expect(markerPlaces('Readonly<{ x: number | Missing }>')).toEqual({ whole: false, keys: new Set(['x']) });
  });

  const rec = records(field('effect', 'string | Missing', { history: true, mechanic: 'none' }), field('nested', '{ a: { b: number | Missing } }', { history: true, mechanic: 'none' }), field('plain', 'number'), field('gift', '{ power: number } | Missing', { history: true, mechanic: 'none' }));
  const groups = [{ id: 'red-blue', generation: 1 }];
  const data = (move: Record<string, unknown>) => new Map<string, unknown>([['versionGroups', groups], ['moves', [{ id: 'tackle', ...move }]]]);
  const found = (move: Record<string, unknown>) => runViewHooks(data(move), VIEW_HOOKS, { records: rec }).map(f => f.message);

  test('a nested marker passes at a listed depth and fails beside it', () => {
    expect(found({ nested: { a: { b: marker('no-source') } } })).toEqual([]);
    expect(found({ nested: { a: { c: marker('no-source') } } })).toEqual(['moves "tackle": a missing marker sits at nested.a.c, and the type does not list Missing there']);
    expect(found({ nested: { z: marker('no-source') } })).toHaveLength(1);
  });

  test('a marker with a note that is not the fixed sentence fails in a snapshot and in an overlay', () => {
    const wrong = { missing: 'no-source', note: 'Because.' };
    expect(found({ effect: wrong })).toEqual(['moves "tackle": the missing marker at effect does not carry the fixed note of no-source']);
    expect(found({ effect: 'x', history: { 'red-blue': { effect: wrong } } })).toEqual(['moves "tackle" in red-blue: the missing marker at effect does not carry the fixed note of no-source']);
    expect(found({ effect: marker('did-not-exist'), history: { 'red-blue': { effect: { ...marker('did-not-exist'), note: NOTES['no-source'] } } } })).toHaveLength(1);
  });

  test('none-in-this-game is refused in the snapshot and below a field', () => {
    expect(found({ effect: marker('none-in-this-game') })[0]).toContain('none-in-this-game sits at effect');
    expect(found({ effect: 'x', history: { 'red-blue': { nested: { a: { b: marker('none-in-this-game') } } } } })[0]).toContain('none-in-this-game sits at nested.a.b');
  });

  test('none-in-this-game on a whole overlay field needs an optional field the snapshot holds', () => {
    const optional = records({ ...field('effect', 'string | Missing', { history: true, mechanic: 'none' }), optional: true });
    const run = (move: Record<string, unknown>, r = optional) => checkOverlays({ data: data(move), records: r }).map(f => f.message);
    expect(run({ effect: 'x', history: { 'red-blue': { effect: marker('none-in-this-game') } } })).toEqual([]);
    expect(run({ effect: marker('did-not-exist'), history: { 'red-blue': { effect: marker('none-in-this-game') } } })).toEqual([]);
    expect(run({ history: { 'red-blue': { effect: marker('none-in-this-game') } } })).toEqual(['moves "tackle" in red-blue: effect is none-in-this-game, and that fits only an optional field the snapshot holds']);
    expect(run({ effect: 'x', history: { 'red-blue': { effect: marker('none-in-this-game') } } }, rec)).toHaveLength(1);
    expect(run({ effect: undefined, history: { 'red-blue': { effect: marker('none-in-this-game') } } })).toHaveLength(1);
  });

  test('a marker in an output outside the history outputs fails, one finding per output, unless the output lists its record', () => {
    const outputs = new Map<string, unknown>([['natures', { adamant: { id: 'adamant', up: marker('no-source') } }], ['games', [{ id: 'red' }]]]);
    expect(checkSnapshotMarkers(outputs, rec).map(f => `${f.check}: ${f.message}`)).toEqual(['history:markers: natures: a missing marker sits at adamant.up, and the type does not list Missing there']);
    expect(checkHistory(outputs, undefined, rec).some(f => f.check === 'history:markers')).toBe(true);
    const listed = new Map<string, unknown>([['natures', { adamant: { id: 'adamant', effect: marker('no-source') } }]]);
    expect(checkSnapshotMarkers(listed, rec, { natures: 'Move' })).toEqual([]);
  });

  test('pokedexes and formesBase hold a marker where their record type lists Missing, and nowhere else', () => {
    const real = loadRecordTypes();
    const ok = new Map<string, unknown>([
      ['pokedexes', { national: { id: 'national', introducedIn: marker('no-source') } }],
      ['formesBase', { 'raichu-mega-x': { id: 'raichu-mega-x', evYield: marker('no-source'), baseExperience: marker('no-source'), height: marker('no-source'), weight: marker('no-source') } }],
    ]);
    expect(checkSnapshotMarkers(ok, real)).toEqual([]);
    const bad = new Map<string, unknown>([['pokedexes', { national: { id: 'national', name: marker('no-source') } }]]);
    expect(checkSnapshotMarkers(bad, real).map(f => f.message)).toEqual(['pokedexes "national": a missing marker sits at name, and the type does not list Missing there']);
  });
});

describe('overlay checks, round two', () => {
  const groups = [{ id: 'red-blue', generation: 1 }, { id: 'gold-silver', generation: 2 }, { id: 'diamond-pearl', generation: 4 }];
  const rec = records(field('power', 'number', { history: true, mechanic: 'none' }), field('type', 'string', { history: true, mechanic: 'presence:type values' }), field('types', 'string[]', { history: true, mechanic: 'presence:type values' }), field('damageTaken', 'Record<TypeId, number | Missing>', { history: true, mechanic: 'presence:type keys' }), field('naturalGift', '{ type: string }', { history: true, mechanic: 'presence:move field' }));
  const typeRows = [{ id: 'normal', introducedIn: 1 }, { id: 'fire', introducedIn: 1 }, { id: 'steel', introducedIn: 2 }, { id: 'unknown', introducedIn: 2, lastGeneration: 4 }, { id: 'stellar', introducedIn: 9 }];
  const messages = (move: Record<string, unknown>, extra: Record<string, unknown> = {}, conflicts?: ExceptionSet) =>
    checkOverlays({ data: new Map<string, unknown>([['versionGroups', groups], ['moves', [{ id: 'tackle', power: 40, ...move }]], ...Object.entries(extra)]), records: rec, conflicts }).map(f => `${f.check}: ${f.message}`);

  test('history:governor skips a group before the governing move exists and still fails from its generation on', () => {
    const items = [{ id: 'oran-berry', fling: 10 }];
    const fling = { id: 'fling', introducedIn: 4 };
    const presence = { 'gold-silver': { moves: { present: [], unknown: ['fling'] } } };
    const itemRec = new Map(rec).set('Item', { name: 'Item', extends: [], fields: [field('fling', 'number', { history: true, mechanic: 'presence:move field' })] });
    const run = (p: unknown) => checkOverlays({ data: new Map<string, unknown>([['versionGroups', groups], ['items', items], ['moves', [fling]], ['presence', p]]), records: itemRec }).map(f => f.message);
    expect(run(presence)).toEqual([]);
    expect(run({ 'diamond-pearl': { moves: { present: [], unknown: ['fling'] } } })).toEqual(['Item.fling is governed by fling, which is unknown in diamond-pearl']);
  });

  test('history:order ignores an unknown field between known ones and still fails known fields out of order', () => {
    expect(messages({ history: { 'red-blue': { power: 1, mystery: 5, type: 'fire' } } }, { types: typeRows })).toContain('history:tags: moves "tackle" in red-blue: overlay field mystery lacks the @history tag');
    expect(messages({ history: { 'red-blue': { type: 'fire', mystery: 5, power: 1 } } }, { types: typeRows }).filter(m => m.startsWith('history:order'))).toEqual(['history:order: moves "tackle" in red-blue: overlay fields are not in record order']);
    expect(messages({ history: { 'red-blue': { power: 1, mystery: 5, type: 'fire' } } }, { types: typeRows }).filter(m => m.startsWith('history:order'))).toEqual([]);
  });

  test('a Forme names its types, and a conflict entry for that path excuses an absent one', () => {
    const entry = (key: string) => ({ key, reason: 'r', added: '2026-01-01' });
    const history = { 'red-blue': { types: ['steel'] } };
    expect(messages({ history }, { types: typeRows })).toEqual(['history:overlay-reference: moves "tackle" in red-blue names type "steel", which is absent there']);
    const wrong = new ExceptionSet('history-conflicts', [entry('move:tackle:type:red-blue')]);
    expect(messages({ history }, { types: typeRows }, wrong)).toHaveLength(1);
    const right = new ExceptionSet('history-conflicts', [entry('move:tackle:types:red-blue')]);
    expect(messages({ history }, { types: typeRows }, right)).toEqual([]);
    expect(right.stale()).toEqual([]);
    const gift = { naturalGift: { type: 'steel' } };
    expect(messages({ history: { 'red-blue': gift } }, { types: typeRows }, new ExceptionSet('history-conflicts', [entry('move:tackle:naturalGift.type:red-blue')]))).toEqual([]);
  });

  test('a presence conflict entry excuses an absent entity, and stays stale for a present one', () => {
    const entry = { key: 'type:dark:presence:red-blue', reason: 'r', added: '2026-01-01' };
    const absent = new ExceptionSet('history-conflicts', [entry]);
    const types = [{ id: 'dark', introducedIn: 2, history: { 'red-blue': { damageTaken: { normal: 2 } } } }, { id: 'normal', introducedIn: 1 }];
    const run = (set: ExceptionSet, rows: unknown[]) => checkOverlays({ data: new Map<string, unknown>([['versionGroups', groups], ['types', rows]]), records: rec, conflicts: set }).map(f => f.message);
    expect(run(absent, types)).toEqual([]);
    expect(absent.stale()).toEqual([]);
    const present = new ExceptionSet('history-conflicts', [entry]);
    const darkPresent = [{ id: 'dark', introducedIn: 1, history: { 'red-blue': { damageTaken: { normal: 2, dark: 1 } } } }, { id: 'normal', introducedIn: 1 }];
    expect(run(present, darkPresent)).toEqual([]);
    expect(present.stale()).toEqual([entry]);
  });

  test('overlay damageTaken rejects non-attacking keys and requires every attacking type present in the group', () => {
    const typesOverlay = (damageTaken: Record<string, unknown>, id = 'fire') => ({ types: [{ id, introducedIn: 1, damageTaken: { normal: 2, fire: 2, steel: 2 }, history: { 'gold-silver': { damageTaken } } }, ...typeRows.filter(t => t.id !== id)] });
    const run = (damageTaken: Record<string, unknown>) => checkOverlays({ data: new Map<string, unknown>([['versionGroups', groups], ...Object.entries(typesOverlay(damageTaken))]), records: rec }).map(f => f.message);
    expect(run({ normal: 1, fire: 1, steel: 1 }).filter(m => m.includes('damageTaken'))).toEqual([]);
    expect(run({ normal: 1, fire: 1, steel: 1, unknown: 1 })).toEqual(['types "fire" in gold-silver: damageTaken keys on "unknown", which never attacks']);
    expect(run({ normal: 1, fire: 1, steel: 1, stellar: 1 })).toContain('types "fire" in gold-silver: damageTaken keys on "stellar", which never attacks');
    expect(run({ normal: 1, fire: 1 })).toContain('types "fire" in gold-silver: damageTaken lacks the attacking type "steel"');
  });

  test('the snapshot chart keys on the attacking types present at generation 9', () => {
    const run = (chart: Record<string, number>) => checkOverlays({ data: new Map<string, unknown>([['versionGroups', groups], ['types', [{ id: 'fire', introducedIn: 1, damageTaken: chart }, ...typeRows.filter(t => t.id !== 'fire')]]]), records: rec }).map(f => f.message);
    expect(run({ normal: 1, fire: 1, steel: 1 })).toEqual([]);
    expect(run({ normal: 1, fire: 1, steel: 1, stellar: 1 })).toEqual(['types "fire": damageTaken keys on "stellar", which is not an attacking type present there']);
    expect(run({ normal: 1, fire: 1 })).toEqual(['types "fire": damageTaken lacks the attacking type "steel"']);
  });

  test('history:null fails a null anywhere in a tagged field, in the snapshot and in an overlay', () => {
    expect(messages({ power: null }).filter(m => m.startsWith('history:null'))).toEqual(['history:null: moves "tackle": power holds null, so write a marker or omit the field']);
    expect(messages({ naturalGift: { type: null } }).filter(m => m.startsWith('history:null'))).toEqual(['history:null: moves "tackle": naturalGift.type holds null, so write a marker or omit the field']);
    expect(messages({ history: { 'red-blue': { types: ['fire', null] } } }, { types: typeRows }).filter(m => m.startsWith('history:null'))).toEqual(['history:null: moves "tackle" in red-blue: types.1 holds null, so write a marker or omit the field']);
  });
});

import { buildBattleRules } from '../../scripts/build/battleRules';
import { buildStatRules } from '../../scripts/build/statRules';

test('the marker check reads the lists inside the stat and battle rule files', () => {
  const known = new Proxy({}, { get: () => ({}) }) as Readonly<Record<string, unknown>>;
  const statRules = buildStatRules(known);
  const battleRules = buildBattleRules(known);
  const real = loadRecordTypes();
  const run = (stat: unknown, battle: unknown) => checkSnapshotMarkers(new Map([['statRules', stat], ['battleRules', battle]]), real).map(f => f.message);
  expect(run(statRules, battleRules)).toEqual([]);
  expect(run(
    { ...statRules, items: [{ ...statRules.items[0], amount: marker('no-source') }] },
    { ...battleRules, balls: [{ ...battleRules.balls[0], ball: marker('no-source') }] },
  )).toEqual([
    'statRules: a missing marker sits at items.0.amount, and the type does not list Missing there',
    'battleRules: a missing marker sits at balls.0.ball, and the type does not list Missing there',
  ]);
});
