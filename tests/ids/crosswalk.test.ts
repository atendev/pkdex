import { describe, expect, test } from 'bun:test';
import { buildCrosswalk, checkCrosswalk, loadCrosswalk, resolveRow } from '../../scripts/ids/crosswalk.ts';
import { checkUniquePokeapiIds, sourceIds } from '../../scripts/ids/sourceIds.ts';
import rows from '../fixtures/sources/pokeapi-rows.json';
import formRows from '../fixtures/sources/pokemon-form-rows.json';

const cw = await loadCrosswalk('crosswalk/crosswalk.json');
const named = (names: string[]) => names.map(name => ({ name }));
const none = new Set<string>();

describe('checked-in crosswalk', () => {
  test('has the 32 appearance entries and 9 Alcremie cream merges', () => {
    expect(cw.entries.filter(e => e.kind === 'appearance')).toHaveLength(32);
    const merges = cw.entries.flatMap(e => (e.kind === 'merge' && e.resource === 'pokemon-form' ? [e] : []));
    expect(merges).toHaveLength(9);
    const creams = merges.filter(m => m.rows.length === 7);
    expect(creams).toHaveLength(9);
    for (const m of creams) expect(m.primary).toMatch(/-strawberry-sweet$/);
  });

  test('default appearances resolve to (forme, appearance) pairs', () => {
    expect(resolveRow(cw, 'pokemon-form', { name: 'burmy-plant' }, none)).toEqual({ kind: 'appearance', forme: 'burmy', appearance: 'plant', via: 'appearance', primary: true });
    expect(resolveRow(cw, 'pokemon-form', { name: 'minior-red' }, none)).toMatchObject({ forme: 'minior', appearance: 'red' });
  });

  test('all 63 Alcremie rows land on nine pairs, one primary each', () => {
    const primaries: string[] = [];
    for (const cream of rows['alcremie-creams']) {
      for (const sweet of rows['alcremie-sweets']) {
        const r = resolveRow(cw, 'pokemon-form', { name: `alcremie-${cream}-${sweet}` }, none);
        expect(r).toMatchObject({ kind: 'appearance', forme: 'alcremie', appearance: cream, via: 'merge' });
        if (r.kind === 'appearance' && r.primary) primaries.push(`${cream}`);
      }
    }
    expect(primaries).toHaveLength(9);
  });

  test('alcremie-gmax matches exactly and is not in the crosswalk', () => {
    expect(resolveRow(cw, 'pokemon-form', { name: 'alcremie-gmax' }, new Set(['alcremie-gmax']))).toMatchObject({ kind: 'id', via: 'exact' });
  });

  test('passes the build check against the fixture rows', () => {
    const forms = rows['pokemon-form'].filter(n => !n.startsWith('alcremie-gmax'));
    const alcremie = rows['alcremie-creams'].flatMap(c => rows['alcremie-sweets'].map(s => `alcremie-${c}-${s}`));
    const errors = checkCrosswalk(cw, {
      rows: { 'pokemon-form': named([...forms, ...alcremie, 'alcremie-gmax']) },
      known: { 'pokemon-form': new Set(['alcremie-gmax', 'giratina-origin', 'burmy-sandy', 'shellos-east', 'vivillon-icy-snow']) },
    });
    expect(errors).toEqual([]);
  });
});

describe('crosswalk kinds and checks', () => {
  const entries = [
    { kind: 'map', resource: 'move', row: 'vice-grip', id: 'vise-grip' },
    { kind: 'split', resource: 'ability', row: 'embody-aspect', ids: ['embody-aspect-teal', 'embody-aspect-wellspring'], spriteOwner: 'embody-aspect-teal' },
    { kind: 'drop', resource: 'type', row: 'unknown', reason: 'not a type' },
    { kind: 'drop', resource: 'ability', predicate: { field: 'id', op: '>', value: 10000 }, reason: 'Conquest only' },
    { kind: 'merge', resource: 'move', rows: ['a--physical', 'a--special'], primary: 'a--physical', target: 'a' },
  ];
  const small = buildCrosswalk({ entries });

  test('map, split, drop, predicate and ID merge', () => {
    expect(resolveRow(small, 'move', { name: 'vice-grip' }, none)).toMatchObject({ kind: 'id', id: 'vise-grip', via: 'map' });
    expect(resolveRow(small, 'ability', { name: 'embody-aspect' }, none)).toMatchObject({ kind: 'split', spriteOwner: 'embody-aspect-teal' });
    expect(resolveRow(small, 'type', { name: 'unknown' }, none)).toEqual({ kind: 'drop', reason: 'not a type' });
    expect(resolveRow(small, 'ability', { name: 'x', id: 10001 }, none)).toEqual({ kind: 'drop', reason: 'Conquest only' });
    expect(resolveRow(small, 'ability', { name: 'x', id: 5 }, none)).toEqual({ kind: 'unresolved' });
    expect(resolveRow(small, 'move', { name: 'a--special' }, none)).toMatchObject({ kind: 'id', id: 'a', primary: false });
  });

  test('exact match comes first and there is no fuzzy fallback', () => {
    expect(resolveRow(small, 'move', { name: 'vice-grip' }, new Set(['vice-grip']))).toMatchObject({ via: 'exact' });
    expect(resolveRow(small, 'pokemon', { name: 'deoxys-normal' }, new Set(['deoxys']))).toEqual({ kind: 'unresolved' });
  });

  test('an entry keyed by numeric id beats an exact name match', () => {
    const dup = buildCrosswalk({ entries: [{ kind: 'merge', resource: 'item', rows: [10, 20], primary: 10, target: 'twin-berry' }] });
    const known = new Set(['twin-berry']);
    expect(resolveRow(dup, 'item', { name: 'twin-berry', id: 10 }, known)).toEqual({ kind: 'id', id: 'twin-berry', via: 'merge', primary: true });
    expect(resolveRow(dup, 'item', { name: 'twin-berry', id: 20 }, known)).toEqual({ kind: 'id', id: 'twin-berry', via: 'merge', primary: false });
    expect(resolveRow(dup, 'item', { name: 'twin-berry', id: 30 }, known)).toMatchObject({ via: 'exact' });
    const rows = [{ name: 'twin-berry', id: 10 }, { name: 'twin-berry', id: 20 }];
    expect(checkCrosswalk(dup, { rows: { item: rows }, known: { item: known }, targets: { item: known } })).toEqual([]);
  });

  test('a predicate cannot rename, a merge needs its primary among its rows, a row has one owner', () => {
    expect(() => buildCrosswalk({ entries: [{ kind: 'map', resource: 'move', predicate: { field: 'id', op: '>', value: 1 }, id: 'x' }] })).toThrow();
    expect(() => buildCrosswalk({ entries: [{ kind: 'merge', resource: 'move', rows: ['a', 'b'], primary: 'c', target: 'a' }] })).toThrow(/primary/);
    expect(() => buildCrosswalk({ entries: [entries[0], entries[0]] })).toThrow(/two entries/);
  });

  test('check reports unresolved closed rows, stale entries, shadowed entries and duplicate source IDs', () => {
    const errors = checkCrosswalk(small, {
      rows: { move: named(['vice-grip', 'new-move', 'gone']), type: named(['unknown']) },
      known: { move: new Set(['gone']) },
      targets: { move: new Set(['vise-grip']) },
    });
    expect(errors.some(e => e.includes('new-move has no match'))).toBe(true);
    expect(errors.some(e => e.includes('stale entry') && e.includes('a--physical'))).toBe(true);
    expect(errors.some(e => e.includes('target a does not exist'))).toBe(true);
    const shadowed = checkCrosswalk(small, { rows: { move: named(['vice-grip']) }, known: { move: new Set(['vice-grip']) } });
    expect(shadowed.some(e => e.includes('matches exactly and also has an entry'))).toBe(true);
  });
});

describe('sourceIds', () => {
  test('omits absent keys and checks uniqueness except for split targets', () => {
    expect(sourceIds('mrmime')).toEqual({ showdown: 'mrmime' });
    const records = [{ id: 'a', sourceIds: sourceIds('a', 'x') }, { id: 'b', sourceIds: sourceIds('b', 'x') }];
    expect(checkUniquePokeapiIds('move', records)).toHaveLength(1);
    expect(checkUniquePokeapiIds('ability', records, new Set(['a', 'b']))).toEqual([]);
  });
});

describe('crosswalk rows against real pokemon-form rows', () => {
  const real = new Map((formRows.rows as { name: string; is_default: boolean }[]).map(r => [r.name, r]));

  test('every row an entry names exists in PokeAPI', () => {
    for (const e of cw.entries.filter(e => e.resource === 'pokemon-form' && !('predicate' in e && e.predicate))) for (const name of 'rows' in e ? e.rows : [(e as { row: string | number }).row]) expect(real.has(String(name))).toBe(true);
  });

  test('every appearance entry names the default form of its owner, except the Vivillon Poke Ball pattern and listed looks', () => {
    const listed = new Set(cw.entries.flatMap(e => (e.kind === 'appearance' && e.default ? [e.forme] : [])));
    for (const e of cw.entries) if (e.kind === 'appearance' && e.row !== 'vivillon-poke-ball' && !listed.has(e.forme)) expect(real.get(String(e.row))?.is_default).toBe(true);
    expect(real.get('vivillon-poke-ball')?.is_default).toBe(false);
  });

  test('every Alcremie cream and sweet row resolves, with alcremie-gmax matching exactly', () => {
    const alcremie = [...real.keys()].filter(n => n.startsWith('alcremie-') && n !== 'alcremie-gmax');
    expect(alcremie).toHaveLength(63);
    for (const name of alcremie) expect(resolveRow(cw, 'pokemon-form', { name }, none).kind).toBe('appearance');
    expect(resolveRow(cw, 'pokemon-form', { name: 'alcremie-gmax' }, new Set(['alcremie-gmax']))).toMatchObject({ kind: 'id', via: 'exact' });
  });
});
