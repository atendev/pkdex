import { describe, expect, test } from 'bun:test';
import { collectIds, deriveFingerprint, diffApi, diffFiles, diffFingerprint, diffIds, pathPattern } from '../../scripts/release/diff';

const field = (name: string, type = 'string', optional = false) => ({ name, type, optional, summary: '', sources: [], crosschecks: [] });

describe('paths', () => {
  test('per-ID files collapse, index and indexes singles stay', () => {
    expect(pathPattern('species/pikachu.json')).toBe('species/*.json');
    expect(pathPattern('species/index.json')).toBe('species/index.json');
    expect(pathPattern('indexes/forme-species.json')).toBe('indexes/forme-species.json');
    expect(pathPattern('indexes/move-learners/tackle.json')).toBe('indexes/move-learners/*.json');
    expect(pathPattern('types.json')).toBe('types.json');
  });
});

describe('collectIds', () => {
  const json: Record<string, unknown> = { 'types.json': { fire: {}, water: {} }, 'abilities.json': [{ id: 'blaze' }], 'formes/index.json': [{ id: 'f2' }, { id: 'f1' }] };
  const ids = collectIds(['species/index.json', 'species/b.json', 'species/a.json', 'types.json', 'abilities.json', 'meta.json', 'renames.json', 'indexes/x.json', 'indexes/move-learners/t.json', 'formes/index.json'], p => json[p]);
  test('lists IDs per type, sorted, reads index-only types, and skips bookkeeping and indexes', () => {
    expect(ids).toEqual({ abilities: ['blaze'], formes: ['f1', 'f2'], species: ['a', 'b'], types: ['fire', 'water'] });
  });
});

describe('diffIds', () => {
  const base = { species: ['a', 'b', 'c'], items: ['x'] };
  test('a removal with no entry is unlisted, with an entry it is a rename', () => {
    const d = diffIds(base, { species: ['a', 'd'], items: ['x'] }, {}, { species: { b: 'd' } });
    expect(d.added).toEqual({ species: ['d'] });
    expect(d.unlisted).toEqual({ species: ['c'] });
    expect(d.renamed).toEqual([{ type: 'species', from: 'b', to: 'd' }]);
  });
  test('an entry dropped from the baseline table is reported', () => {
    const d = diffIds(base, base, { species: { z: 'a' } }, {});
    expect(d.removedEntries).toEqual([{ type: 'species', from: 'z' }]);
  });
  test('an unchanged list reports nothing', () => {
    expect(diffIds(base, base, {}, {})).toEqual({ added: {}, unlisted: {}, renamed: [], removedEntries: [] });
  });
});

describe('diffFiles', () => {
  const base = { 'meta.json': '1', 'manifest.json': '1', 'species/a.json': 'h', 'species/b.json': 'h', 'types.json': 't' };
  test('meta.json and manifest.json are ignored', () => {
    expect(diffFiles(base, { ...base, 'meta.json': '2', 'manifest.json': '2' }).identical).toBe(true);
  });
  test('removed per-ID files with a covered key are not removed paths', () => {
    const next = { ...base, 'species/c.json': 'n' } as Record<string, string>;
    delete next['species/b.json'];
    const d = diffFiles(base, next, new Set(['b']));
    expect(d.removed).toEqual(['species/b.json']);
    expect(d.removedPaths).toEqual([]);
    expect(diffFiles(base, next).removedPaths).toEqual(['species/b.json']);
    expect(d.perType).toEqual({ species: 2 });
  });
  test('a removed single file is always a removed path', () => {
    const next = { ...base } as Record<string, string>;
    delete next['types.json'];
    expect(diffFiles(base, next, new Set(['types'])).removedPaths).toEqual(['types.json']);
  });
});

describe('fingerprint', () => {
  const records = new Map([['Species', [field('id'), field('name', 'string', true)]]]);
  const fp = deriveFingerprint(1, ['species/a.json', 'species/b.json', 'types.json'], records);
  test('derives sorted patterns and fields', () => {
    expect(fp.paths).toEqual(['species/*.json', 'types.json']);
    expect(fp.entities.Species!.name).toEqual({ type: 'string', optional: true });
  });
  test('an added optional field and an added path are additive', () => {
    const next = deriveFingerprint(1, ['species/a.json', 'types.json', 'moves/a.json'], new Map([['Species', [field('id'), field('name', 'string', true), field('extra', 'number', true)]]]));
    const d = diffFingerprint(fp, next);
    expect(d.breaking).toEqual([]);
    expect(d.additive).toEqual(['path moves/*.json was added', 'Species.extra was added']);
  });
  test('removed, retyped and loosened fields are breaking, tightened is additive', () => {
    const d = diffFingerprint(fp, deriveFingerprint(1, ['species/a.json'], new Map([['Species', [field('name', 'number', false)]]])));
    expect(d.breaking).toContain('path types.json was removed');
    expect(d.breaking).toContain('Species.id was removed');
    expect(d.breaking).toContain('Species.name changed type from string to number');
    const loose = diffFingerprint(fp, deriveFingerprint(1, ['species/a.json', 'types.json'], new Map([['Species', [field('id', 'string', true), field('name', 'string', false)]]])));
    expect(loose.breaking).toEqual(['Species.id became optional']);
    expect(loose.additive).toEqual(['Species.name became required']);
  });
  test('a removed record is breaking', () => {
    expect(diffFingerprint(fp, { ...fp, entities: {} }).breaking).toEqual(['record Species was removed']);
  });
});

describe('diffApi', () => {
  const a = '// ===== a.d.ts =====\n/** doc */\nexport declare function f(x: string): void;\nexport interface T { a: string }\n';
  test('doc edits and additions are not removals', () => {
    const b = a.replace('doc', 'new doc') + 'export declare const z: number;\n';
    expect(diffApi(a, b)).toEqual({ removed: [], added: ['export declare const z: number;'] });
  });
  test('a changed signature shows as a removal', () => {
    expect(diffApi(a, a.replace('x: string', 'x: number')).removed).toEqual(['export declare function f(x: string): void;']);
  });
});

test('a dropped Draft Factory part removes no ID and no path', () => {
  const paths = ['competitive/random-battles/9/draft-factory/1.json', 'competitive/random-battles/9/draft-factory/2.json'];
  expect(collectIds(paths, () => ({}))).toEqual({});
  expect(diffFiles({ [paths[0]!]: 'a', [paths[1]!]: 'b' }, { [paths[0]!]: 'a' }).removedPaths).toEqual([]);
});
