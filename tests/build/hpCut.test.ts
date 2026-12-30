import { describe, expect, test } from 'bun:test';
import type { Move as PkmnMove } from '@pkmn/dex';
import { hpCutOf, moveCandidates } from '../../scripts/build/moves';
import { loadBase } from '../../scripts/history/base';

const move = (over: Record<string, unknown>) => ({ id: 'x', desc: '', ...over }) as unknown as PkmnMove;
const max = (n: number, d: number) => [{ target: 'user', fraction: [n, d], of: 'max' }];
const faint = [{ target: 'user', fraction: [1, 1], of: 'current' }];

describe('hpCutOf', () => {
  test('reads exactly these moves, each from its first generation and unchanged after', () => {
    const found: Record<string, [number, unknown]> = {};
    for (let generation = 1; generation <= 9; generation++) {
      for (const { id } of moveCandidates()) {
        const held = loadBase(generation).move(id);
        const cut = held && hpCutOf(held);
        if (!cut) continue;
        found[held.id] ??= [generation, cut];
        expect(cut).toEqual(found[held.id]![1] as typeof cut);
      }
    }
    expect(found).toEqual({
      substitute: [1, max(1, 4)], selfdestruct: [1, faint], explosion: [1, faint], curse: [2, [{ target: 'user', fraction: [1, 2], of: 'max', userType: 'ghost' }]], bellydrum: [2, max(1, 2)], memento: [3, faint],
      struggle: [4, max(1, 4)], healingwish: [4, faint], lunardance: [4, faint], finalgambit: [5, faint], mindblown: [7, max(1, 2)],
      mistyexplosion: [8, faint], steelbeam: [8, max(1, 2)], clangoroussoul: [8, max(33, 100)],
      chloroblast: [9, max(1, 2)], filletaway: [9, max(1, 2)], shedtail: [9, max(1, 2)],
    });
  });

  test('gives Curse a cost that only a Ghost pays', () => {
    expect(hpCutOf(move({ id: 'curse' }))).toEqual([{ target: 'user', fraction: [1, 2], of: 'max', userType: 'ghost' }]);
  });

  test('fails where a cost flag and the text disagree', () => {
    expect(() => hpCutOf(move({ struggleRecoil: true }))).toThrow('struggleRecoil');
    expect(() => hpCutOf(move({ mindBlownRecoil: true, desc: 'The user loses 1/4 of its maximum HP.' }))).toThrow('mindBlownRecoil');
  });

  test('fails on a text reading beside selfdestruct', () => {
    expect(() => hpCutOf(move({ selfdestruct: 'always', desc: 'The user loses 1/2 of its maximum HP.' }))).toThrow('selfdestruct');
  });

  test('fails on a cost the pattern cannot read', () => {
    expect(() => hpCutOf(move({ desc: 'The user is losing half of its maximum HP.' }))).toThrow('neither read nor left out');
  });
});
