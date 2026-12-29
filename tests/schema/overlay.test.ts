import { describe, expect, test } from 'bun:test';
import { z } from 'zod';
import { checkOverlaySchemas, loadRecordTypes } from '../../scripts/checks/history';
import type { InterfaceDoc } from '../../scripts/docs/records';
import { marker } from '../../scripts/history/markers';
import { ShadowMoveSchema } from '../../scripts/schema/moves';
import { deriveOverlaySchema, overlaySchemas, placeCodes, toJsonSchemas } from '../../scripts/schema/index';

const field = (name: string, type: string, extra: { optional?: boolean; history?: boolean; mechanic?: string } = {}) =>
  ({ name, optional: false, type, summary: 's', sources: ['pkmn'], crosschecks: [], ...extra });
const records = (...fields: ReturnType<typeof field>[]): Map<string, InterfaceDoc> => new Map([['R', { name: 'R', extends: [], fields }]]);

describe('derived overlay schemas', () => {
  const schemas = overlaySchemas();

  test('every record with history gets a strict schema of its @history fields, each optional', () => {
    expect(Object.keys(schemas).sort()).toEqual(['ability', 'forme', 'item', 'move', 'shadowMove', 'species', 'type']);
<<<<<<< HEAD
    expect(Object.keys(schemas.type.shape)).toEqual(['damageTaken']);
    expect(Object.keys(schemas.forme.shape)).toEqual(['types', 'baseStats', 'abilities', 'hiddenAbilityUnreleased', 'hiddenAbilityMaleOnly', 'weight', 'height', 'evYield', 'baseExperience']);
=======
    expect(Object.keys(schemas.type.shape)).toEqual(['damageTaken', 'immuneTo']);
    expect(Object.keys(schemas.forme.shape)).toEqual(['types', 'baseStats', 'abilities', 'hiddenAbilityUnreleased', 'weight', 'height', 'evYield', 'baseExperience']);
>>>>>>> wayfinder/restore-omitted-data-build-master
    expect(schemas.type.safeParse({}).success).toBe(true);
    expect(schemas.type.safeParse({ damageTaken: { fire: 2 }, lastGeneration: 4 }).success).toBe(false);
  });

  test('a Shadow move overlay and a standard one each refuse the fields of the other, and a Shadow record refuses another key', () => {
    expect(Object.keys(schemas.shadowMove!.shape)).toEqual(['power', 'effect', 'shortEffect', 'hpCut']);
    expect(schemas.move.safeParse({ removesScreens: ['reflect'] }).success).toBe(false);
    expect(schemas.shadowMove!.safeParse({ pp: 5 }).success).toBe(false);
    expect(ShadowMoveSchema.shape.history.safeParse({ colosseum: {}, xd: {} }).success).toBe(false);
  });

  test('the type overlay holds a chart of numbers and no-source markers, and nothing else', () => {
    const ok = (value: unknown) => schemas.type.safeParse(value).success;
    expect(ok({ damageTaken: { fire: 0.5, water: marker('no-source') } })).toBe(true);
    expect(ok({ damageTaken: { fire: marker('did-not-exist') } })).toBe(false);
    expect(ok({ damageTaken: { fire: marker('none-in-this-game') } })).toBe(false);
    expect(ok({ damageTaken: { fire: { missing: 'no-source', note: 'Some other sentence.' } } })).toBe(false);
    expect(ok({ damageTaken: marker('no-source') })).toBe(false);
    expect(ok({ damageTaken: { fire: null } })).toBe(false);
  });

  test('a required forme field cannot be none-in-this-game', () => {
    expect(schemas.forme.safeParse({ evYield: marker('did-not-exist') }).success).toBe(true);
    expect(schemas.forme.safeParse({ evYield: marker('none-in-this-game') }).success).toBe(false);
    expect(schemas.forme.safeParse({ hiddenAbilityUnreleased: marker('none-in-this-game') }).success).toBe(true);
  });

  test('a field with no place for a marker takes only a value', () => {
    expect(schemas.move.safeParse({ priority: 1 }).success).toBe(true);
    expect(schemas.move.safeParse({ priority: marker('no-source') }).success).toBe(false);
    expect(schemas.move.safeParse({ power: marker('no-source') }).success).toBe(true);
    expect(schemas.move.safeParse({ gimmick: 'z' }).success).toBe(false);
  });

  test('a whole-field place takes the codes its governor and optionality allow', () => {
    const doc = records(
      field('a', 'number | Missing', { history: true, mechanic: 'effortYield field' }),
      field('b', 'number | Missing', { history: true, optional: true, mechanic: 'none' }),
    );
    const schema = deriveOverlaySchema('R', z.object({ a: z.number(), b: z.number().optional() }).strict(), doc);
    expect(schema.safeParse({ a: marker('did-not-exist'), b: marker('none-in-this-game') }).success).toBe(true);
    expect(schema.safeParse({ a: marker('none-in-this-game') }).success).toBe(false);
    expect(schema.safeParse({ b: marker('did-not-exist') }).success).toBe(false);
    expect(schema.safeParse({ a: marker('no-source'), b: marker('no-source') }).success).toBe(true);
    expect(schema.safeParse({ a: 1, b: 2 }).success).toBe(true);
  });

  test('a nested place takes did-not-exist only under a part governor', () => {
    const shape = z.object({ abilities: z.object({ '0': z.string(), H: z.string().optional() }).strict() }).strict();
    const part = deriveOverlaySchema('R', shape, records(field('abilities', '{ 0: string; H?: string | Missing }', { history: true, mechanic: 'abilities field; hiddenAbilities part' })));
    const none = deriveOverlaySchema('R', shape, records(field('abilities', '{ 0: string; H?: string | Missing }', { history: true, mechanic: 'abilities field' })));
    expect(part.safeParse({ abilities: { '0': 'x', H: marker('did-not-exist') } }).success).toBe(true);
    expect(none.safeParse({ abilities: { '0': 'x', H: marker('did-not-exist') } }).success).toBe(false);
    expect(none.safeParse({ abilities: { '0': 'x', H: marker('no-source') } }).success).toBe(true);
    expect(part.safeParse({ abilities: { '0': marker('no-source') } }).success).toBe(false);
  });

  test('a field that lists Missing as a whole and below takes both markers', () => {
    const shape = z.object({ abilities: z.object({ '0': z.string(), H: z.string().optional() }).strict() }).strict();
    const both = deriveOverlaySchema('R', shape, records(field('abilities', '{ 0: string; H?: string | Missing } | Missing', { history: true, mechanic: 'abilities field; hiddenAbilities part' })));
    expect(both.safeParse({ abilities: marker('did-not-exist') }).success).toBe(true);
    expect(both.safeParse({ abilities: { '0': 'x', H: marker('did-not-exist') } }).success).toBe(true);
    expect(both.safeParse({ abilities: { '0': marker('no-source') } }).success).toBe(false);
  });

  test('placeCodes lists no-source everywhere and the other codes by governor', () => {
    expect(placeCodes({ optional: false, mechanic: 'none' }, true)).toEqual(['no-source']);
    expect(placeCodes({ optional: true, mechanic: 'x field' }, true)).toEqual(['no-source', 'did-not-exist', 'none-in-this-game']);
    expect(placeCodes({ optional: true, mechanic: 'x field' }, false)).toEqual(['no-source']);
  });

  test('a @history tag on a field the schema lacks, or a place the schema cannot hold, fails the derivation', () => {
    expect(() => deriveOverlaySchema('R', z.object({}).strict(), records(field('gone', 'number', { history: true })))).toThrow('no such field');
    expect(() => deriveOverlaySchema('R', z.object({ a: z.number() }).strict(), records(field('a', '{ x: number | Missing }', { history: true })))).toThrow('cannot hold a marker');
  });

  test('every record type that lists Missing is derived without throwing', () => {
    expect(() => overlaySchemas(loadRecordTypes())).not.toThrow();
  });

  test('the type overlay schema is stable (snapshot)', () => {
    expect(JSON.parse(JSON.stringify(toJsonSchemas().typeOverlay))).toMatchSnapshot();
  });

  test('the JSON schemas of every overlay are objects that allow no other property', () => {
    const js = toJsonSchemas() as Record<string, { type: string; additionalProperties: boolean; required?: string[] }>;
    for (const name of ['speciesOverlay', 'formeOverlay', 'moveOverlay', 'abilityOverlay', 'typeOverlay', 'itemOverlay']) {
      expect(js[name]!.type).toBe('object');
      expect(js[name]!.additionalProperties).toBe(false);
      expect(js[name]!.required ?? []).toEqual([]);
    }
  });
});

describe('history:schema', () => {
  test('passes a valid overlay and fails a field that is not a history field, a bad marker place and a wrong value', () => {
    const good = new Map<string, unknown>([['types', [{ id: 'fire', history: { 'red-blue': { damageTaken: { fire: 0.5 } } } }]]]);
    expect(checkOverlaySchemas(good)).toEqual([]);
    const bad = new Map<string, unknown>([
      ['types', [{ id: 'fire', history: { 'red-blue': { lastGeneration: 4 }, 'gold-silver': { damageTaken: { fire: marker('did-not-exist') } }, yellow: { damageTaken: { fire: 'x' } } } }]],
      ['moves', [{ id: 'tackle', history: { 'red-blue': { priority: marker('no-source') } } }]],
    ]);
    const findings = checkOverlaySchemas(bad);
    expect(findings.map(f => f.check)).toEqual(['history:schema', 'history:schema', 'history:schema', 'history:schema']);
    expect(findings.map(f => f.message.split(':')[0])).toEqual(['moves "tackle" in red-blue', 'types "fire" in red-blue', 'types "fire" in gold-silver', 'types "fire" in yellow']);
  });

  test('caps the findings of one output', () => {
    const overlays = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`g${i}`, { lastGeneration: 1 }]));
    const findings = checkOverlaySchemas(new Map<string, unknown>([['types', [{ id: 'fire', history: overlays }]]]));
    expect(findings).toHaveLength(21);
    expect(findings.at(-1)!.message).toBe('10 more types overlays failed the derived overlay schema');
  });
});
