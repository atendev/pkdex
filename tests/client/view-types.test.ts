import { expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { z } from 'zod';
import { GROUP_INDEX_FIELDS } from '../../scripts/build/indexes';
import { overlaySchemas } from '../../scripts/schema/index';

const root = fileURLToPath(new URL('../..', import.meta.url));

type Zod = z.ZodType;
const bare = (schema: Zod): Zod => (schema instanceof z.ZodOptional ? bare(schema.unwrap() as Zod) : schema);
const isMarker = (schema: Zod) => schema instanceof z.ZodObject && 'missing' in schema.shape;
const members = (schema: Zod): Zod[] => (bare(schema) instanceof z.ZodUnion ? (bare(schema) as z.ZodUnion).options.flatMap(o => members(o as Zod)) : [bare(schema)]);
const marks = (schema: Zod) => members(schema).some(isMarker);

/** The keys one level below a field, each with whether the overlay takes a marker there. `*` is every key of a record. */
function keys(schema: Zod): [string, boolean][] {
  return members(schema).filter(m => !isMarker(m)).flatMap((member): [string, boolean][] => {
    if (member instanceof z.ZodObject) return Object.entries(member.shape as Record<string, Zod>).map(([k, v]) => [k, marks(v)]);
    if (member instanceof z.ZodRecord) return [['*', marks(member.valueType as Zod)]];
    return [];
  });
}

const RECORDS = { species: 'Species', forme: 'Forme', move: 'StandardMove', ability: 'Ability', type: 'StandardType', item: 'Item' } as const;
const ROWS = { formes: ['FormeRow', 'forme'], moves: ['MoveRow', 'move'], abilities: ['AbilityRow', 'ability'] } as const;
const SHADOW_ROW_MARKERS = new Set(['moves.pp', 'moves.flags']);

test('a view type holds Missing exactly where an overlay schema takes a marker', () => {
  const schemas = overlaySchemas();
  const expected: [label: string, type: string, marked: boolean][] = [];
  for (const [entity, record] of Object.entries(RECORDS)) {
    for (const [field, schema] of Object.entries(schemas[entity as keyof typeof RECORDS].shape as Record<string, Zod>)) {
      const type = `Field<AsOf<${record}>, '${field}'>`;
      expected.push([`${entity}.${field}`, `Has<${type}>`, marks(schema)]);
      for (const [key, marked] of keys(schema)) expected.push([`${entity}.${field}.${key}`, `Has<Key<${type}, ${key === '*' ? 'string' : `'${key}'`}>>`, marked]);
    }
  }
  for (const [kind, [row, entity]] of Object.entries(ROWS)) {
    for (const field of GROUP_INDEX_FIELDS[kind as keyof typeof ROWS]) {
      const schema = (schemas[entity].shape as Record<string, Zod>)[field]!;
      expected.push([`${kind} row ${field}`, `Has<Field<ViewRow<${row}>, '${field}'>>`, marks(schema) || SHADOW_ROW_MARKERS.has(`${kind}.${field}`)]);
    }
  }
  expected.push(['forme.heldItems', `Has<Field<AsOf<Forme>, 'heldItems'>>`, true]);

  const marked = expected.filter(e => e[2]).map(e => e[0]);
  for (const place of ['forme.abilities.H', 'forme.baseStats.atk', 'type.damageTaken.*', 'move.pp', 'species.eggGroups']) expect(marked).toContain(place);

  const file = `${root}tests/client/view-types.generated.ts`;
  const head = [
    `import type { Ability, AbilityRow, AsOf, Forme, FormeRow, Item, Missing, MoveRow, Species, StandardMove, StandardType, ViewRow } from '../../src/index.ts';`,
    `type Field<T, K extends string> = T extends { presence: 'present' | 'unknown' } ? (K extends keyof T ? T[K] : never) : never;`,
    `type Key<V, K extends string> = Exclude<V, Missing | undefined> extends infer O ? (O extends unknown ? (K extends keyof O ? O[K] : never) : never) : never;`,
    `type Has<T> = [Extract<T, Missing>] extends [never] ? false : true;`,
  ];
  const source = [...head, ...expected.map(([, type, has], i) => `export const place${i}: ${type} = ${has};`)].join('\n');

  const { options } = ts.parseJsonConfigFileContent(ts.readConfigFile(`${root}tests/client/tsconfig.json`, ts.sys.readFile).config, ts.sys, `${root}tests/client`);
  const host = ts.createCompilerHost(options);
  const { getSourceFile, fileExists } = host;
  host.getSourceFile = (name, language, ...rest) => (name === file ? ts.createSourceFile(name, source, language, true) : getSourceFile.call(host, name, language, ...rest));
  host.fileExists = name => name === file || fileExists.call(host, name);

  const wrong = ts.getPreEmitDiagnostics(ts.createProgram([file], options, host)).map(d => {
    const line = d.file?.fileName === file ? d.file.getLineAndCharacterOfPosition(d.start!).line - head.length : -1;
    return expected[line]?.[0] ?? ts.flattenDiagnosticMessageText(d.messageText, '\n');
  });
  expect(wrong).toEqual([]);
}, 180_000);
