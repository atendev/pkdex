import { describe, expect, test } from 'bun:test';
import { loadBase } from '../../scripts/history/base';

const hidden = (generation: number, species: string) => (loadBase(generation).species(species)!.abilities as { H?: string }).H;

describe('@pkmn base', () => {
  test('keeps a later hidden ability after an earlier generation is read', () => {
    expect(hidden(4, 'milotic')).toBeUndefined();
    expect(hidden(3, 'milotic')).toBeUndefined();
    expect(hidden(5, 'milotic')).toBe('Cute Charm');
    expect(hidden(9, 'milotic')).toBe('Cute Charm');
  });
});
