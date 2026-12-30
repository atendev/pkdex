import { describe, expect, it } from 'bun:test';
import { buildRaids, type RaidInput } from '../../scripts/build/raids';
import type { PkhexRaidRow } from '../../scripts/history/pkhexRaids';

const den = (locations: number[], extra: Partial<PkhexRaidRow> = {}): PkhexRaidRow => ({ game: 'sword', kind: 'max-raid', species: 1, form: 0, minLevel: 15, maxLevel: 20, locations, ...extra });
const input = (extra: Partial<RaidInput>): RaidInput => ({
  raids: [],
  outbreaks: [],
  formeOf: () => ({ forme: 'bulbasaur' }),
  moves: { tackle: { num: 33, type: 'normal' }, payback: { num: 371, type: 'dark' }, 'shadow-down': { num: 371, type: 'shadow' } },
  places: { sword: { 122: 'rolling-fields', 144: 'stony-wilderness' }, scarlet: { 6: 'south-province-area-one', 10: 'asado-desert' }, violet: { 6: 'south-province-area-one', 10: 'asado-desert' } },
  games: ['sword', 'scarlet', 'violet'],
  ...extra,
});

describe('raids and event outbreaks', () => {
  it('merges den rows that differ only by den number', () => {
    const built = buildRaids(input({ raids: [den([144]), den([122]), den([122], { gigantamax: true })] }));
    expect(built.raids.bulbasaur).toEqual([
      { game: 'sword', forme: 'bulbasaur', kind: 'max-raid', locations: ['rolling-fields'], minLevel: 15, maxLevel: 20, gigantamax: true },
      { game: 'sword', forme: 'bulbasaur', kind: 'max-raid', locations: ['rolling-fields', 'stony-wilderness'], minLevel: 15, maxLevel: 20 },
    ]);
  });

  it('gives outbreaks equal but for place one row in each game, without the places that join to nothing', () => {
    const outbreak = { species: 1, form: 0, minLevel: 10, maxLevel: 20 };
    const built = buildRaids(input({ outbreaks: [{ ...outbreak, locations: [10] }, { ...outbreak, locations: [6, 99] }] }));
    const row = { forme: 'bulbasaur', locations: ['asado-desert', 'south-province-area-one'], minLevel: 10, maxLevel: 20 };
    expect(built.outbreaks.bulbasaur).toEqual([{ game: 'scarlet', ...row }, { game: 'violet', ...row }]);
    expect(built.findings.map(f => f.message)).toContain('scarlet: location numbers that join to no location: 99');
  });

  it('reads a move number as the main series move where a Shadow move shares it', () => {
    expect(buildRaids(input({ raids: [den([], { moves: [371] })] })).raids.bulbasaur![0]!.moves).toEqual(['payback']);
  });

  it('fails on a move or a form it cannot name', () => {
    expect(() => buildRaids(input({ raids: [den([], { moves: [999] })] }))).toThrow('unknown move 999');
    expect(() => buildRaids(input({ raids: [den([])], formeOf: () => undefined }))).toThrow('no forme for species 1 form 0');
  });
});
