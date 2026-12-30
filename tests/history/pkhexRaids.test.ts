import { describe, expect, test } from 'bun:test';
import { decodeRaids, PKHEX_RAID_CODE, PKHEX_RAID_PKL } from '../../scripts/history/pkhexRaids';

const CODE: Record<string, string> = {
  Encounters8Nest: `
    public static ReadOnlySpan<byte> GetNestLocations(byte nestIndex) => nestIndex switch
    {
        000 => [144, 134], // a comment
        _ => [],
    };
    internal const int Watchtower = 126;
    internal const int MaxLair = 244;
    internal static readonly EncounterStatic8NC[] Crystal_SWSH =
    [
        new(SW  ) { Species = 782, Level = 16, Ability = A3, IVs = new(31,31,31,-1,-1,-1), DynamaxLevel = 2, Moves = new(033,029,525,043) }, // name
    ];`,
  EncounterStatic8N: 'private static ReadOnlySpan<byte> LevelCaps => [ 15, 20, 25, 30 ];',
  EncounterStatic8U: 'DynamaxLevel = 8;\n FlawlessIVCount = 4;',
  EncounterTera9: ['BaseSL', 'BaseVL', 'KitakamiSL', 'KitakamiVL', 'Blueberry'].map(n => `public static short GetRateTotal${n}(int star) => star switch\n {\n 1 => ${n === 'BaseVL' ? 5700 : 5800},\n _ => 0,\n };`).join('\n'),
  RibbonIndex: 'public enum RibbonIndex : byte { ChampionKalos, MarkRowdy, MAX_COUNT, }',
};

const u16 = (n: number) => [n & 255, n >> 8];
/** Species 1 in every file, so that each file has one row. */
const tera = [...u16(1), 0, 0, 1, 0, 0, 12, ...u16(33), 0, 0, 0, 0, 0, 0, 1, 0, 1, 20, ...u16(0), ...u16(0xffff)];
const event = (index: number) => {
  const row = new Array<number>(62).fill(0);
  row.splice(0, 8, ...u16(1), 0, 0, 0, 0, 0, 75);
  row.splice(16, 4, 1, index, 5, 30);
  row.splice(0x14 + 8, 8, ...u16(100), ...u16(100), ...u16(200), ...u16(0));
  row[0x34] = 25;
  return row;
};
const outbreak = [...u16(1), 0, 255, 10, 20, 1, 0b101, 0, 0, 0, 1, 6, 0b1001, ...new Array<number>(14).fill(0)];
const PKL: Record<string, number[]> = {
  sw_nest: [...u16(1), 0, 255, 0, 0, 0, 0, 1, 1], sh_nest: [...u16(1), 0, 1, 4, 1, 9, 0, 0, 2],
  sw_dist: [...u16(1), 0, 255, ...new Array<number>(8).fill(0), 17, 0x81, 0x21, 3], sh_dist: [...u16(1), 0, 4, ...new Array<number>(8).fill(0), 17, 1, 1, 3],
  swsh_underground: [...u16(1), 0, 65, ...new Array<number>(8).fill(0), 1, 0],
  gem_paldea: tera, gem_kitakami: tera, gem_blueberry: tera, dist_paldea: event(7), might_paldea: event(9), outbreak_paldea: outbreak,
};
const files = (pkl = PKL, code = CODE) => Object.fromEntries([
  ...PKHEX_RAID_PKL.map(path => [path, new Uint8Array(pkl[path.match(/encounter_(\w+)\.pkl/)![1]!]!)]),
  ...PKHEX_RAID_CODE.map(path => [path, new TextEncoder().encode(code[path.match(/(\w+)\.cs/)![1]!]!)]),
]);

describe('decodeRaids', () => {
  const { raids, outbreaks } = decodeRaids(files());
  const of = (kind: string, game: string) => raids.find(r => r.kind === kind && r.game === game)!;

  test('gives a den its places, stars and level range', () => {
    expect(of('max-raid', 'sword')).toEqual({ game: 'sword', kind: 'max-raid', species: 1, form: 0, locations: [144, 134], minStars: 1, maxStars: 2, minLevel: 15, maxLevel: 30, ivs: { perfect: 1 } });
  });

  test('keeps no event index and no running minimum', () => {
    expect(of('tera-event', 'scarlet')).toEqual({ game: 'scarlet', kind: 'tera-event', species: 1, form: 0, minStars: 5, maxStars: 5, minLevel: 75, maxLevel: 75, weights: [{ stage: 1, weight: 30, total: 200 }] });
    expect(raids.some(r => r.kind === 'tera-event' && r.game === 'violet')).toBe(false);
    expect(Object.keys(of('max-raid-event', 'sword'))).not.toContain('index');
  });

  test('gives a permanent Tera raid to each game whose minimum is not -1, with that game\'s pool total', () => {
    expect(raids.filter(r => r.kind === 'tera' && r.map === 'paldea').map(r => [r.game, r.weights])).toEqual([['scarlet', [{ weight: 20, total: 5800 }]]]);
  });

  test('reads the places of an outbreak from the base number and its set bits, and the mark from its number', () => {
    expect(outbreaks).toEqual([{ species: 1, form: 0, minLevel: 10, maxLevel: 20, locations: [6, 9], ribbon: 'rowdy-mark', weather: ['normal', 'raining'], shiny: 'always' }]);
  });

  test('fails on a value or a field it does not know', () => {
    expect(() => decodeRaids(files({ ...PKL, sw_nest: [...u16(1), 0, 7, 0, 0, 0, 0, 1, 1] }))).toThrow('has gender 7');
    expect(() => decodeRaids(files(PKL, { ...CODE, Encounters8Nest: CODE.Encounters8Nest!.replace('DynamaxLevel = 2,', 'Extra = 2, DynamaxLevel = 2,') }))).toThrow('sets Extra');
    expect(() => decodeRaids(files(PKL, { ...CODE, Encounters8Nest: CODE.Encounters8Nest!.replace('DynamaxLevel = 2,', 'Extra = -1, DynamaxLevel = 2,') }))).toThrow('holds "Extra = -1,"');
  });
});
