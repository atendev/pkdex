import { describe, expect, test } from 'bun:test';
import { Dex } from '@pkmn/dex';
import { pkmnItems } from '../../scripts/build/items.ts';

describe('species and item facts', () => {
  test('Berserk Gene is an item and the CAP items stay out', () => {
    const ids = new Set<string>(pkmnItems().map(i => i.id));
    expect(ids.has('berserkgene')).toBe(true);
    expect(Dex.items.get('crucibellite').exists).toBe(true);
    expect(ids.has('crucibellite')).toBe(false);
    expect(ids.has('vilevial')).toBe(false);
  });
});
