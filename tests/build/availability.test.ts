import { describe, expect, test } from 'bun:test';
import { Dex } from '@pkmn/dex';
import { availabilityOf } from '../../scripts/build/lib/availability';

describe('availability of @pkmn isNonstandard', () => {
  test('G-Max moves and Legends: Arceus items are past content', () => {
    expect(availabilityOf('Gmax')).toBe('past');
    expect(availabilityOf('Legends')).toBe('past');
  });

  test('every non-CAP, non-Custom entry of the installed dex maps to a value', () => {
    const entries = [...Dex.species.all(), ...Dex.moves.all(), ...Dex.abilities.all(), ...Dex.items.all()];
    for (const e of entries) {
      if (e.isNonstandard === 'CAP' || e.isNonstandard === 'Custom') continue;
      expect(() => availabilityOf(e.isNonstandard)).not.toThrow();
    }
  });
});
