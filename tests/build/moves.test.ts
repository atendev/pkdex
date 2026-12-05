import { describe, expect, test } from 'bun:test';
import { moveCandidates } from '../../scripts/build/moves';

describe('move candidates', () => {
  test('hold one entry per @pkmn ID, so the Hidden Power type variants are left out', () => {
    const moves = moveCandidates();
    expect(moves.filter(m => m.id === 'hiddenpower').map(m => String(m.name))).toEqual(['Hidden Power']);
    expect(new Set(moves.map(m => m.id)).size).toBe(moves.length);
  });
});
