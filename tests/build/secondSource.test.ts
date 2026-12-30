import { describe, expect, test } from 'bun:test';
import { checkSecondSource, comparable } from '../../scripts/build/lib/secondSource';

describe('the second-source text check', () => {
  test('ignores case, punctuation, accents and spacing', () => {
    expect(comparable('Pokémon’s  “treat” — tasty!')).toBe(comparable('Pokemon\'s "treat", tasty'));
  });

  test('leaves out and lists a text the second source words differently or lacks', () => {
    const rows = [{ name: 'a', text: 'Same words.' }, { name: 'b', text: 'Wiki prose.' }, { name: 'c', text: 'Unseen.' }];
    const result = checkSecondSource(rows, r => r.name, r => r.text, new Map([['a', 'same words'], ['b', 'game words']]));
    expect(result).toEqual({ passed: [rows[0]!], left: ['b', 'c'] });
  });
});
