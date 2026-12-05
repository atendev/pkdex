import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseAliases, parseRecords } from '../../scripts/docs/records';
import { collectIds, deriveFingerprint, diffApi, diffFingerprint, diffIds, fingerprintRecords, pathPatterns } from '../../scripts/release/diff';
import { classifyTypeChange, expandAliases } from '../../scripts/release/types';

function fingerprintOf(source: string, roots = ['Root']) {
  const dir = mkdtempSync(join(tmpdir(), 'pkdex-fp-'));
  try {
    const path = join(dir, 'records.ts');
    writeFileSync(path, source);
    return deriveFingerprint(1, [], fingerprintRecords(parseRecords(path), parseAliases(path), roots));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('reach', () => {
  test('covers untagged interfaces a root reaches through fields, maps and union aliases, and tagged ones no root reaches', () => {
    const fp = fingerprintOf(`
      export type Id = string;
      export type Entry = Left | Right;
      export interface Left { a: Id }
      export interface Right { b: Id }
      export interface Overlay { power?: number }
      export interface Root { history?: Partial<Record<Id, Overlay>>; entry: Entry }
      export interface Index {
        /** @source derived */
        c: string;
      }
      export interface ClientOnly { d: string }
    `);
    expect(Object.keys(fp.entities)).toEqual(['Index', 'Left', 'Overlay', 'Right', 'Root']);
  });
  test('covers a parent interface reached only through extends, at any depth', () => {
    const fp = fingerprintOf('export interface Grand { a: string } export interface Parent extends Grand { b: string } export interface Root extends Parent { c: string }');
    expect(Object.keys(fp.entities)).toEqual(['Grand', 'Parent', 'Root']);
    expect(Object.keys(fp.entities.Root!)).toEqual(['a', 'b', 'c']);
  });
  test('a root may be an alias, and an unknown root fails', () => {
    const source = 'export type Root = Left | Right; export interface Left { a: string } export interface Right { b: string }';
    expect(Object.keys(fingerprintOf(source).entities)).toEqual(['Left', 'Right']);
    expect(() => fingerprintOf(source, ['Gone'])).toThrow('unknown record type Gone');
  });
});

describe('alias expansion', () => {
  const aliases = new Map([['Id', 'string'], ['Kind', "'a' | 'b'"], ['Outer', 'Kind[]']]);
  test('expands one level, keeps the name of a primitive alias and never expands Missing', () => {
    expect(expandAliases('Kind', aliases)).toBe("'a' | 'b'");
    expect(expandAliases('Kind[] | Id', aliases)).toBe("('a' | 'b')[] | Id<string>");
    expect(expandAliases('Outer', aliases)).toBe('Kind[]');
    expect(expandAliases('Kind | Missing', new Map([...aliases, ['Missing', '{ missing: string }']]))).toBe("('a' | 'b') | Missing");
  });
  test('widening an alias is additive and narrowing it is breaking', () => {
    const of = (kind: string) => fingerprintOf(`export type Kind = ${kind}; export interface Root { kinds: Kind[] }`);
    const narrow = of("'a' | 'b'");
    const wide = of("'a' | 'b' | 'c'");
    expect(diffFingerprint(narrow, wide)).toEqual({ breaking: [], additive: ["Root.kinds widened from ('a' | 'b')[] to ('a' | 'b' | 'c')[]"] });
    expect(diffFingerprint(wide, narrow).breaking).toEqual(["Root.kinds narrowed from ('a' | 'b' | 'c')[] to ('a' | 'b')[]"]);
  });
  test.each([
    ["'a' | 'b'", "'b' | 'a'", 'same'],
    ["'a'", "'a' | 'b'", 'widened'],
    ['1 | 2', '1 | 2 | 3', 'widened'],
    ["{ k: 'a' } | { k: 'b' }", "{ k: 'a' } | { k: 'b' } | { k: 'c' }", 'widened'],
    ["{ k: 'a'; v?: 'x' }", "{ k: 'a'; v?: 'x' | 'y' }", 'widened'],
    ["Record<'a', number>", "Record<'a' | 'b', number>", 'widened'],
    ["'a' | 'b'", "'a' | 'c'", 'retyped'],
    ["'a'", "'a' | null", 'retyped'],
    ['number', 'number | string', 'retyped'],
    ['FormeId<string>', 'SpeciesId<string>', 'retyped'],
    ['number', 'number | Missing', 'retyped'],
    ["'a' | 'b'", "'a' | 'b' | Missing", 'retyped'],
    ["{ k: 'a' }[]", "({ k: 'a' } | { k: 'b'; v: number | Missing })[]", 'retyped'],
  ] as const)('%s to %s is %s', (before, after, change) => {
    expect(classifyTypeChange(before, after)).toBe(change);
  });
});

describe('API report', () => {
  const report = (a: string[], b: string[]) => ['// ===== a.d.ts =====', ...a, '// ===== b.d.ts =====', ...b].join('\n');
  test('a change to one of two identical lines shows', () => {
    const d = diffApi(report(['x?: string;', 'x?: string;'], []), report(['x?: string;', 'x?: number;'], []));
    expect(d).toEqual({ removed: ['x?: string;'], added: ['x?: number;'] });
  });
  test('lines are counted per file', () => {
    const d = diffApi(report(['x: string;'], ['y: string;']), report(['y: string;'], ['x: string;']));
    expect(d.removed).toEqual(['x: string;', 'y: string;']);
  });
});

describe('presence rosters', () => {
  const paths = ['presence/red-blue.json', 'presence/xd.json'];
  test('fold into one path pattern', () => {
    expect(pathPatterns(paths)).toEqual(['presence/*.json']);
  });
  test('read as presence IDs, and a removal is breaking unless renamed', () => {
    const base = collectIds(paths, () => ({}));
    expect(base).toEqual({ presence: ['red-blue', 'xd'] });
    const next = collectIds(paths.slice(0, 1), () => ({}));
    expect(diffIds(base, next, {}, {}).unlisted).toEqual({ presence: ['xd'] });
    expect(diffIds(base, next, {}, { presence: { xd: 'red-blue' } }).unlisted).toEqual({});
  });
});
