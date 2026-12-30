import { describe, expect, test } from 'bun:test';
import {
  decodeCard8, decodeEvent1, decodeEvent2, decodePcjp, decodePcny, decodePgf, decodeSpeciesTable, decodeWc3, decodeWc4,
  extractPkhexEvent, pk4Of, pkhexEventAdapter, PKHEX_EVENT_SOURCE_NAMES, type PkhexEventData, type PkhexEventTable,
} from '../../scripts/history/pkhexEventSource';

const put16 = (d: Uint8Array, at: number, value: number) => { d[at] = value & 0xff; d[at + 1] = value >> 8; };
const put32 = (d: Uint8Array, at: number, value: number) => { put16(d, at, value & 0xffff); put16(d, at + 2, value >>> 16); };

describe('Game Boy and Game Boy Advance tables', () => {
  test('reads a Generation 1 record', () => {
    expect(decodeEvent1(Uint8Array.from([151, 5, 1, 0, 0, 0, 2, 1])).rows).toEqual([{ species: 151, form: 0, level: 5, moves: [1] }]);
  });

  test('takes the current level and the shiny flag of a Generation 2 record', () => {
    expect(decodeEvent2(Uint8Array.from([25, 5, 84, 45, 0, 0, 0, 40, 1, 0, 0, 0])).rows).toEqual([{ species: 25, form: 0, level: 40, moves: [84, 45], shiny: 'always' }]);
  });

  test('fails on a partial record and an unknown flag', () => {
    expect(() => decodeEvent1(new Uint8Array(7))).toThrow('whole number');
    expect(() => decodeEvent2(Uint8Array.from([25, 5, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0]))).toThrow('flags');
  });

  test('reads a New York record', () => {
    const d = new Uint8Array(12);
    put16(d, 0, 300);
    d[2] = 5;
    put16(d, 4, 45);
    expect(decodePcny(d).rows).toEqual([{ species: 300, form: 0, level: 5, moves: [45], ball: 4 }]);
  });
});

const wc3 = (entry: string) => `
internal static class EncountersWC3 {
  private static readonly EncounterGift3[] Common = [
    ${entry}
  ];
  private static readonly EncounterGift3[] Japan = [];
  private static readonly EncounterGift3[] International = [];
  private static readonly EncounterGift3[] Eggs = [];
  internal static readonly EncounterGift3[] Encounter_WC3 = [..Common];
}`;

describe('Generation 3 sources', () => {
  test('reads numbers and no names, taking an absent Shiny as random', () => {
    const table = decodeWc3(wc3('new(385, 05, R) { Moves = new(273,093,000,000), Method = BACD_R, ID32 = 20043, OriginalTrainerName = "A // }", Language = (int)English }, // Jirachi'));
    expect(table.rows).toEqual([{ species: 385, form: 0, level: 5, moves: [273, 93], ball: 4, shiny: 'possible' }]);
    expect(JSON.stringify(table)).not.toContain('20043');
  });

  test('fails on an unknown property, constructor or method', () => {
    expect(() => decodeWc3(wc3('new(1, 5, R) { Moves = new(1,0,0,0), Gender = 1 },'))).toThrow('property Gender');
    expect(() => decodeWc3(wc3('new(1, R) { Moves = new(1,0,0,0) },'))).toThrow('constructor');
    expect(() => decodeWc3(wc3('new(1, 5, R) { Moves = new(1,0,0,0), Method = NEW },'))).toThrow('method NEW');
    expect(() => decodeWc3(wc3('Other(1),'))).toThrow('cannot read');
  });

  test('reads the Japanese species lists at the gift level, with no moves', () => {
    const distribution = 'private static ReadOnlySpan<ushort> Distro1 => [252, 255]; AddDistro(arr, ref i, Distro1, First);';
    expect(decodePcjp(distribution, 'public const byte Level = 10;').rows.map(r => [r.species, r.level, r.moves])).toEqual([[252, 10, []], [255, 10, []]]);
    expect(() => decodePcjp(`${distribution} ReadOnlySpan<ushort> Distro2 => [1];`, 'const byte Level = 10;')).toThrow('adds');
  });
});

/** A party Pokemon with its checksum, encrypted the way `Decrypt45` undoes: PID 0x2000 picks block order 1 (0132). */
function pk4(pid: number, fill: (d: Uint8Array) => void): { plain: Uint8Array; stored: Uint8Array } {
  const plain = new Uint8Array(236);
  put32(plain, 0, pid);
  fill(plain);
  const sum = Array.from({ length: 64 }, (_, w) => plain[8 + w * 2]! | (plain[9 + w * 2]! << 8)).reduce((a, b) => (a + b) & 0xffff, 0);
  put16(plain, 6, sum);
  const stored = Uint8Array.from(plain);
  stored.set(plain.subarray(8 + 96, 8 + 128), 8 + 64);
  stored.set(plain.subarray(8 + 64, 8 + 96), 8 + 96);
  const crypt = (from: number, to: number, seed: number) => {
    for (let at = from; at < to; at += 2) {
      seed = (Math.imul(0x41c64e6d, seed) + 0x6073) >>> 0;
      stored[at]! ^= (seed >>> 16) & 0xff;
      stored[at + 1]! ^= seed >>> 24;
    }
  };
  crypt(8, 136, sum);
  crypt(136, 236, pid);
  return { plain, stored };
}

describe('binary cards', () => {
  test('Generation 4: decrypts the Pokemon and fixes gender, nature and ability by a fixed PID', () => {
    const { plain, stored } = pk4(0x2000, d => {
      put16(d, 8, 25);
      put16(d, 0x28, 85);
      d[0x40] = 1 << 1;
      d[0x83] = 16;
      d[0x8c] = 50;
    });
    expect(pk4Of(stored)).toEqual(plain);
    const card = new Uint8Array(0x358 * 2);
    card[0] = 1;
    card.set(stored, 8);
    card[0x358] = 3;
    expect(decodeWc4(card)).toEqual({ cards: 2, rows: [{ species: 25, form: 0, level: 50, moves: [85], gender: 1, nature: 0x2000 % 25, ability: 0, ball: 16 }] });
  });

  test('Generation 5: reads a Pokemon card and skips an item card', () => {
    const cards = new Uint8Array(0xcc * 2 + 2);
    const d = cards.subarray(0, 0xcc);
    d[0xb3] = 1;
    d[0x0e] = 16;
    put16(d, 0x1a, 251);
    d[0x34] = 0xff;
    d[0x35] = 2;
    d[0x36] = 3;
    d[0x37] = 2;
    d.set([0xfe, 0xff, 0xff, 0xff, 0xff, 0xff], 0x43);
    d[0x5b] = 30;
    cards[0xcc + 0xb3] = 2;
    expect(decodePgf(cards)).toEqual({ cards: 2, rows: [{ species: 251, form: 0, level: 30, moves: [], shiny: 'always', perfectIvs: 3, ball: 16 }] });
    d[0xb3] = 9;
    expect(() => decodePgf(cards)).toThrow('card type 9');
  });

  test('Generation 9: converts the species number and computes a fixed PID shiny state', () => {
    const d = new Uint8Array(0x2c8);
    d[0x11] = 1;
    put16(d, 0x238, 917);
    d.set([0, 0, 50, 0, 3, 2, 4], 0x23a);
    put32(d, 0x18, 0x00010002);
    put32(d, 0x24, 0x00010002);
    d.set([31, 31, 31, 31, 31, 31], 0x268);
    expect(decodeCard8('wc9', d, [1]).rows).toEqual([{ species: 918, form: 0, level: 50, moves: [], shiny: 'always', gender: 0, nature: 3, ability: 2, ivs: { hp: 31, atk: 31, def: 31, spe: 31, spa: 31, spd: 31 }, ball: 4 }]);
    d[0x240] = 7;
    expect(() => decodeCard8('wc9', d, [])).toThrow('shiny type 7');
  });

  test('reads the species table numbers only', () => {
    expect(decodeSpeciesTable('Table9InternalToNational =>\n [ 001, -02, // x\n 003,\n ];')).toEqual([1, -2, 3]);
    expect(() => decodeSpeciesTable('')).toThrow('Table9InternalToNational');
  });

  test('fails on a missing file', () => {
    expect(() => extractPkhexEvent({}, 'x')).toThrow('is missing');
  });
});

test('the adapter rejects a cache of another commit', () => {
  const sources = Object.fromEntries(PKHEX_EVENT_SOURCE_NAMES.map(name => [name, { cards: 0, rows: [] } satisfies PkhexEventTable as PkhexEventTable])) as PkhexEventData['sources'];
  expect(() => pkhexEventAdapter.check({ repo: '', commit: 'other', files: {}, sources })).toThrow('expected');
});
