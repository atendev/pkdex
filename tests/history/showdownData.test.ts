import { describe, expect, test } from 'bun:test';
import { CODE, parseShowdownTable } from '../../scripts/history/showdownData';

describe('parseShowdownTable', () => {
  test('reads literals without running anything', () => {
    const source = `import x from 'y';
export const Pokedex: import('z').Table = {
  meganium: { inherit: true, num: -1, types: ['Grass', "Fairy"], gen: undefined, onHit() { throw new Error(); }, f: () => 1, "a b": null },
};`;
    const table = parseShowdownTable('pokedex.ts', source, 'Pokedex');
    expect(table.meganium).toEqual({ inherit: true, num: -1, types: ['Grass', 'Fairy'], gen: undefined, onHit: CODE, f: CODE, 'a b': null } as never);
  });

  test('throws on anything that would need evaluating', () => {
    for (const body of ['{ a: other }', '{ ...other }', '{ [k]: 1 }', '{ a: call() }']) {
      expect(() => parseShowdownTable('f.ts', `export const T = ${body};`, 'T')).toThrow();
    }
    expect(() => parseShowdownTable('f.ts', 'export const T = {};', 'U')).toThrow('no table');
    expect(() => parseShowdownTable('f.ts', 'export const T = {', 'T')).toThrow();
  });
});
