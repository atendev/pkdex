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
    expect(rows[0]).toEqual({ game: 'colosseum', species: 1, level: 30, heartGauge: 3000, moves: [1, 2, 3, 4], location: 5, eReader: false });
    expect(rows[40]!.eReader).toBe(true);
  });

  it('pairs each Shadow move with its purification move', () => {
    expect(build([row], [entry]).bySpecies.get(122)!.records).toEqual([
      { game: 'xd', level: 42, heartGauge: 6500, catchRate: 90, moves: ['shadow-storm', 'encore'], purificationMoves: ['psychic'] },
    ]);
  });

  it('gives Suicune two rows, one for each move set, with the places PKHeX lists and rematches from PokeAPI', () => {
    const suicune: ShadowPokemonRow = {
      game: 'colosseum', dex: 245, species: 'suicune', level: 40, heartGauge: 13000, catchRate: 3,
      moves: [{ move: 'shadowrush', shadow: true }, { move: 'bite', shadow: false }, { move: 'mist', shadow: false }, { move: 'surf', shadow: false }], purified: ['raindance', 'hydropump'],
    };
    const known = { 'shadow-rush': { type: 'shadow' }, bite: { type: 'dark', num: 44 }, mist: { type: 'ice', num: 54 }, surf: { type: 'water', num: 57 }, 'rain-dance': { type: 'water', num: 240 }, 'hydro-pump': { type: 'water', num: 56 } };
    const at = (move: number, location: number): PkhexShadow => ({ game: 'colosseum', species: 245, level: 40, heartGauge: 13000, moves: [240, 44, 54, move], location, eReader: false });
    const built = buildShadowPokemon({
      rows: [suicune], pkhex: [at(57, 110), at(56, 125), at(57, 55), at(57, 999)], almars, moves: known,
      moveId: key => Object.keys(known).find(id => id.replace('-', '') === key),
      places: { colosseum: { 110: 'realgam-tower', 125: 'deep-colosseum', 55: 'the-under' } },
      rematches: new Set(['colosseum/suicune/the-under']),
    });
    expect(built.bySpecies.get(245)!.records.map(r => ({ moves: r.moves, places: r.places }))).toEqual([
      { moves: ['shadow-rush', 'bite', 'mist', 'surf'], places: [{ location: 'realgam-tower' }, { location: 'the-under', rematch: true }] },
      { moves: ['shadow-rush', 'bite', 'mist', 'hydro-pump'], places: [{ location: 'deep-colosseum' }] },
    ]);
  });

  it('takes the e-Reader mark from the entry that agrees with the row', () => {
    const { records } = build([row], [{ ...entry, level: 10, eReader: true }, entry]).bySpecies.get(122)!;
    expect(records[0]!.eReader).toBeUndefined();
    expect(build([row], [{ ...entry, heartGauge: 0, eReader: true }]).bySpecies.get(122)!.records[0]!.eReader).toBe(true);
  });

  it('puts Colosseum first whatever the order of the rows', () => {
    const colo = { ...row, game: 'colosseum' as const };
    const { records } = build([row, colo], [entry, { ...entry, game: 'colosseum' }]).bySpecies.get(122)!;
    expect(records.map(r => r.game)).toEqual(['colosseum', 'xd']);
  });

  it("reports where Almar's differs and ships Bulbapedia's value", () => {
    const listed = { species: 'mrmime', level: 41, moves: ['shadowstorm', 'encore'], purified: ['psychic'], catchRate: 90, heartGauge: 6500, heldItem: null };
    const differing = { colosseum: { shadowPokemon: [] }, xd: { shadowPokemon: [listed] } } as unknown as AlmarsData;
    const built = buildShadowPokemon({ rows: [row], pkhex: [entry], almars: differing, moves, moveId: key => Object.keys(moves).find(id => id.replace('-', '') === key) });
    expect(built.findings).toEqual([{ severity: 'report', check: 'shadow-pokemon-almars', message: "xd mrmime: level 42, Almar's has 41" }]);
    expect(built.bySpecies.get(122)!.records[0]!.level).toBe(42);
  });

  it('accepts a purification value past the Shadow moves only where another PKHeX entry holds it', () => {
    const built = build([{ ...row, purified: ['psychic', 'psychic'] }], [entry, { ...entry, moves: [94, 94] }]);
    expect(built.bySpecies.get(122)!.records[0]!.purificationMoves).toEqual(['psychic']);
  });

  it('fails where PKHeX disagrees or lists a Pokémon Bulbapedia does not', () => {
    expect(() => build([row], [{ ...entry, level: 43 }])).toThrow('level 43');
    expect(() => build([row], [entry, { ...entry, species: 1 }])).toThrow('Bulbapedia does not');
    expect(() => build([{ ...row, purified: ['psychic', 'encore'] }], [entry])).toThrow('one purification move too many');
  });
});
