import { describe, expect, it } from 'bun:test';
import { buildShadowPokemon } from '../../scripts/build/shadowPokemon';
import type { AlmarsData } from '../../scripts/history/almarsSource';
import { extractShadowPokemon, type ShadowPokemonRow } from '../../scripts/history/bulbapediaShadowPokemon';
import { decodeShadow, type PkhexShadow } from '../../scripts/history/pkhexSource';

const line = (dex: number) => `{{lop/shadow|${dex}S|Mr. Mime|42|6,500|Shadow Storm|XD|Encore|Normal||||Electric|XD|Cipher Admin|Gorigan|[[Citadark Isle|Isle]]|catchrate= 90<ref>x|y</ref>|pure1=Psychic|pure1t=Psychic|helditem=[[Magnet]]}}`;

const row: ShadowPokemonRow = {
  game: 'xd', dex: 122, species: 'mrmime', level: 42, heartGauge: 6500, catchRate: 90,
  moves: [{ move: 'shadowstorm', shadow: true }, { move: 'encore', shadow: false }], purified: ['psychic'],
};
const entry: PkhexShadow = { game: 'xd', species: 122, level: 42, heartGauge: 6500, moves: [94, 227], eReader: false };
const moves = { 'shadow-storm': { type: 'shadow' }, encore: { type: 'normal', num: 227 }, psychic: { type: 'psychic', num: 94 } };
const almars = { colosseum: { shadowPokemon: [] }, xd: { shadowPokemon: [] } } as unknown as AlmarsData;
const build = (rows: ShadowPokemonRow[], pkhex: PkhexShadow[]) =>
  buildShadowPokemon({ rows, pkhex, almars, moves, moveId: key => Object.keys(moves).find(id => id.replace('-', '') === key) });

describe('Shadow Pokémon', () => {
  it('reads a row into numbers and join keys', () => {
    const [first] = extractShadowPokemon(Array.from({ length: 100 }, () => line(122)).join('\n'), 'test');
    expect(first).toEqual(row);
  });

  it('reads PKHeX entries and marks the e-Reader ones', () => {
    const one = (n: number) => `new(${n}, 03000, First) { Species = ${n}, Level = 30, Moves = new(001,002,003,004), Location = 005 },`;
    const source = ` Shadow =\n${Array.from({ length: 40 }, (_, i) => one(i + 1)).join('\n')}\n EReader =\n${one(99)}`;
    const rows = decodeShadow('colosseum', new TextEncoder().encode(source));
    expect(rows).toHaveLength(41);
    expect(rows[0]).toEqual({ game: 'colosseum', species: 1, level: 30, heartGauge: 3000, moves: [1, 2, 3, 4], eReader: false });
    expect(rows[40]!.eReader).toBe(true);
  });

  it('pairs each Shadow move with its purification move', () => {
    expect(build([row], [entry]).bySpecies.get(122)!.records).toEqual([
      { game: 'xd', level: 42, heartGauge: 6500, catchRate: 90, moves: ['shadow-storm', 'encore'], purificationMoves: ['psychic'] },
    ]);
  });

  it('fails where PKHeX disagrees or lists a Pokémon Bulbapedia does not', () => {
    expect(() => build([row], [{ ...entry, level: 43 }])).toThrow('level 43');
    expect(() => build([row], [entry, { ...entry, species: 1 }])).toThrow('Bulbapedia does not');
    expect(() => build([{ ...row, purified: ['psychic', 'encore'] }], [entry])).toThrow('one purification move too many');
  });
});
