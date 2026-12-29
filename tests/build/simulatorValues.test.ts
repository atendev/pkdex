import { describe, expect, test } from 'bun:test';
import { Dex } from '@pkmn/dex';
import { moveEffectFields } from '../../scripts/build/moves.ts';
import { buildTypeHistory } from '../../scripts/history/typeOverlays.ts';
import { marker } from '../../scripts/history/markers.ts';

const fields = (id: string) => moveEffectFields(Dex.moves.get(id), { raw: (Dex.data.Moves as Record<string, object>)[id]!, generation: 9 });

describe('simulator values', () => {
  test('type immunity is stated only where a move departs from the default', () => {
    expect(fields('thunderwave').typeImmunity).toBe('applies');
    expect(fields('thousandarrows').typeImmunity).toEqual({ ignored: ['ground'] });
  });

  test('a move that borrows an effect has its length', () => {
    expect(fields('baddybad').fieldEffect).toMatchObject({ id: 'reflect', turns: 5 });
  });

  test('an older generation keeps the length of a move\'s own effect', () => {
    const older = (id: string, generation: 2 | 3 | 4) => moveEffectFields(Dex.forGen(generation).moves.get(id), { raw: {}, generation });
    expect(older('perishsong', 4).effectTurns).toBe(4);
    expect(older('yawn', 3).ailments).toContainEqual({ volatile: 'yawn', target: 'target', turns: 2 });
  });

  test('a length that code picks at random is left out', () => {
    const bide = moveEffectFields(Dex.forGen(2).moves.get('bide'), { raw: {}, generation: 2 });
    expect(bide.ailments?.some(a => a.turns !== undefined)).toBeFalsy();
    expect(bide.effectTurns).toBeUndefined();
  });

  test('type immunities are no-source in the Arceus and Z-A groups', () => {
    const fire = { id: 'fire', name: 'Fire', introducedIn: 1, damageTaken: {}, immuneTo: ['brn'] } as never;
    const built = buildTypeHistory({ fire }, undefined, { 'legends-arceus': { generation: 8 }, 'legends-za': { generation: 9 }, 'mega-dimension': { generation: 9 } });
    for (const group of ['legends-arceus', 'legends-za', 'mega-dimension']) expect(built.fire!.history![group]).toEqual({ immuneTo: marker('no-source') });
  });
});
