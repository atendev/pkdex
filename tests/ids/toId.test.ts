import { describe, expect, test } from 'bun:test';
import { Dex } from '@pkmn/dex';
import { ID_PATTERN, isId, toId } from '../../scripts/ids/toId.ts';
import fixture from '../fixtures/sources/toid-cases.json';

describe('toId', () => {
  for (const [name, expected] of fixture.cases as [string, string][]) {
    test(`${JSON.stringify(name)} -> ${expected}`, () => expect(toId(name)).toBe(expected));
  }

  test('rejects names that give no valid ID', () => {
    expect(() => toId('')).toThrow(RangeError);
    expect(() => toId('...')).toThrow(RangeError);
    expect(() => toId('1234')).toThrow(RangeError);
  });

  test('isId enforces the pattern and the no-all-digits rule', () => {
    expect(isId('raichu-alola')).toBe(true);
    for (const bad of ['Raichu', 'raichu-', '-raichu', 'a--b', '123', '1-2', '']) expect(isId(bad)).toBe(false);
  });

  const tables = {
    species: Dex.species.all().filter(s => !s.isNonstandard || (s.isNonstandard !== 'CAP' && s.isNonstandard !== 'Custom')),
    abilities: Dex.abilities.all().filter(a => a.isNonstandard !== 'CAP'),
    items: Dex.items.all().filter(i => i.isNonstandard !== 'CAP'),
    natures: Dex.natures.all(),
    types: Dex.types.all().filter(t => t.exists && t.id !== '' && t.name !== '???'),
  };
  for (const [table, rows] of Object.entries(tables)) {
    test(`every @pkmn ${table} name gives a unique valid ID`, () => {
      const seen = new Map<string, string>();
      for (const row of rows) {
        const id = toId(row.name);
        expect(ID_PATTERN.test(id)).toBe(true);
        expect(seen.get(id)).toBeUndefined();
        seen.set(id, row.name);
      }
    });
  }

  test('moves are unique per @pkmn id, with the 17 typed Hidden Powers sharing one ID', () => {
    const seen = new Map<string, string>();
    for (const move of Dex.moves.all().filter(m => m.isNonstandard !== 'CAP')) {
      const id = toId(move.name.startsWith('Hidden Power') ? 'Hidden Power' : move.name);
      const prev = seen.get(id);
      if (prev !== undefined) expect(prev).toBe(move.id);
      seen.set(id, move.id);
    }
  });
});
