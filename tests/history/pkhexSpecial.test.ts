import { describe, expect, test } from 'bun:test';
import { decodeSpecial } from '../../scripts/history/pkhexSpecial';

const file = (body: string) => `namespace PKHeX.Core;\ninternal static class Test\n{\n${body}\n}`;
const decode = (name: string, body: string, hasHidden = () => true) => decodeSpecial({ sources: { [name]: file(body) }, hasHidden, expected: [] });

describe('decodeSpecial', () => {
  test('reads IVs with Speed fourth, leaves -1 random, and drops names, IDs and comments', () => {
    const rows = decode('Encounters6XY', `
      internal static readonly EncounterTrade6[] TradeGift_XY =
      [
        // new(TradeNames, 99, XY, 1,1,1,1) { Species = 1 },
        new(TradeNames, 00, XY, 01,3,23,049) { Species = 129, Level = 05, Ability = OnlyFirst, TID16 = 44285, Gender = 0, OTGender = 0, IVs = new(-1,31,-1,30,-1,-1), Nature = Nature.Adamant }, // Name
      ];`);
    expect(rows).toEqual([{
      array: 'Encounters6XY.TradeGift_XY', games: ['x', 'y'], species: 129, form: 0, level: 5, trade: true, gender: 'male', nature: 'adamant', ball: 'poke-ball', abilitySlot: '0',
      ivs: { atk: 31, spe: 30 }, shinyLocked: true,
    }]);
  });

  test('gives a Generation 3 trade the nature of its PID and no level', () => {
    const [row] = decode('Encounters3RSE', `
      internal static readonly EncounterTrade3[] TradeGift_RS =
      [ new(TradeNames, 00, RS, 0x0000000D, 296, 05) { Ability = OnlySecond, TID16 = 1, OTGender = 0, Gender = 0, IVs = new(5,5,4,4,4,4), Contest = TradeContest_Tough } ];`);
    expect(row).toMatchObject({ nature: 'jolly', abilitySlot: '1', trade: true });
    expect(row).not.toHaveProperty('level');
  });

  test('marks a gift egg and keeps no location it has not been met at', () => {
    const [row] = decode('Encounters5BW', `
      public static readonly EncounterStatic5[] Encounter_BW = [ new(BW) { FixedBall = Ball.Poke, Species = 636, Level = 01, EggLocation = 60003, Location = 0 } ];`);
    expect(row).toEqual({ array: 'Encounters5BW.Encounter_BW', games: ['black', 'white'], species: 636, form: 0, level: 1, egg: true, eggLocation: 60003, ball: 'poke-ball' });
  });

  test('copies a template, and collapses entries that differ only in what is not kept', () => {
    const rows = decode('Encounters6AO', `
      private static readonly EncounterStatic6 BaseCosplay = new(ORAS) { Species = 025, Level = 20, Location = 178, Form = 6 };
      private static readonly EncounterStatic6[] Encounter_AO_Regular =
      [
        BaseCosplay with {Form = 1, Moves = new(098, (int)Move.MeteorMash)},
        BaseCosplay,
        BaseCosplay with { ContestCool = 70 },
      ];`);
    expect(rows.map(r => [r.form, r.moves])).toEqual([[1, [98, 309]], [6, undefined]]);
  });

  test('takes a DreamWorld entry as a choice of moves with the species ability, and marks event promotions', () => {
    const rows = decode('Encounters5Dream', `
      internal static readonly EncounterStatic5Entree[] Common = DreamWorldEntry.GetArray(Gen5,
      [
        new(019, 10, 098, 382, 231),
        new(134, 10, Gender: 0, Promotion: Eeveelutions),
      ]);`, () => false);
    expect(rows).toEqual([{ array: 'Encounters5Dream.Common', games: ['black', 'white', 'black-2', 'white-2'], species: 19, form: 0, level: 10, location: 75, abilitySlot: '0', shinyLocked: true, moveChoices: [98, 382, 231] }, expect.objectContaining({ species: 134, promotion: true })]);
  });

  test('marks roaming Pokemon, Generation 2 ones by their place', () => {
    const rows = decode('Encounters2', `
      public static readonly EncounterStatic2[] StaticC = [ new(243, 40, C) { Location = 002 }, new(245, 40, C) { Location = 023 } ];`);
    expect(rows.map(r => r.roaming)).toEqual([true, undefined]);
  });

  test('passes over methods and the lists it excludes', () => {
    expect(decode('Encounters9', `
      internal static readonly EncounterArea9[] Slots = EncounterArea9.GetAreas(Get("wild_paldea", "sv"u8), SV);
      private static readonly string[][] TradeNames = GetLanguageStrings("tradesv", 10);
      public static byte Count(byte i) => i switch { 0 => 1, _ => 2 };
      public static int Sum() { var x = 1; return x; }`)).toEqual([]);
  });

  test.each([
    ['a new list', 'public static readonly EncounterStatic9[] Encounter_New = [];', 'neither decoded nor excluded'],
    ['a new list of another shape', 'public static readonly ImmutableArray<EncounterStatic9> Encounter_New = [];', 'neither decoded nor excluded'],
    ['an unknown property', 'public static readonly EncounterStatic9[] StaticSL = [ new(SL) { Species = 1, Level = 5, Location = 1, Sparkle = 1 } ];', 'sets Sparkle'],
    ['an unknown ball', 'public static readonly EncounterStatic9[] StaticSL = [ new(SL) { Species = 1, Level = 5, Location = 1, FixedBall = Ball.Park } ];', 'has ball Park'],
    ['an unknown version', 'public static readonly EncounterStatic9[] StaticSL = [ new(XX) { Species = 1, Level = 5, Location = 1 } ];', 'unknown GameVersion'],
    ['an extra argument', 'public static readonly EncounterStatic9[] StaticSL = [ new(SL, 2) { Species = 1, Level = 5 } ];', 'more than its class takes'],
    ['an unknown class', 'public static readonly EncounterStatic10[] StaticSL = [];', 'unknown class'],
  ])('fails on %s', (_, body, message) => {
    expect(() => decode('Encounters9', body)).toThrow(message);
  });

  test('fails when an expected list is absent', () => {
    expect(() => decodeSpecial({ sources: {}, hasHidden: () => true, expected: ['Encounters9.StaticSL'] })).toThrow('is missing');
  });
});
