import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { applyOverlay } from '../../src/overlay';
import { buildShadowMoves } from '../../scripts/build/shadow';
import { checkOverlaySchemas, loadRecordTypes, markerHook } from '../../scripts/checks/history';
import type { ShadowExtract, ShadowRushExtract } from '../../scripts/history/bulbapediaShadow';
import type { Finding } from '../../scripts/pipeline/report';
import type { BulbapediaData } from '../../scripts/history/bulbapediaSource';
import { AbilityMapSchema, FormeMapSchema, MoveMapSchema, XdCode } from '../../scripts/history/xdCode';
import type { XdCodeData } from '../../scripts/history/xdCodeSource';
import type { Comparison } from '../../scripts/history/conflicts';
import { TargetTableSchema } from '../../scripts/history/targets';
import type { RawMoveValues, RawShadowMove } from '../../scripts/pipeline/rawTypes';
import type { TextRedactions } from '../../scripts/pipeline/redactions';

const fixture = <T>(name: string): T => JSON.parse(new TextDecoder().decode(Bun.gunzipSync(readFileSync(`tests/fixtures/pipeline/${name}.json.gz`)))) as T;
const rows = fixture<RawShadowMove[]>('shadowMoves');
const targets = TargetTableSchema.parse(JSON.parse(readFileSync('tables/pokeapi-move-targets.json', 'utf8'))).entries;
const redactions = { text: (_k: string, _i: string, _f: string, value?: string) => value } as unknown as TextRedactions;

const values = [
  { name: 'swords-dance', accuracy: null, movetarget: { name: 'user' } },
  { name: 'pound', accuracy: 100, movetarget: { name: 'selected-pokemon' } },
  { name: 'razor-wind', accuracy: 100, movetarget: { name: 'all-opponents' } },
  { name: 'haze', accuracy: null, movetarget: { name: 'entire-field' } },
  { name: 'spikes', accuracy: null, movetarget: { name: 'opponents-field' } },
] as unknown as RawMoveValues[];

const used = new Set(rows.map(r => r.movetarget!.name));
const moves = [
  { id: 'swordsdance', accuracy: true as const, target: 'self' },
  { id: 'pound', accuracy: 100, target: 'normal' },
  { id: 'razorwind', accuracy: 100, target: 'allAdjacentFoes' },
  { id: 'haze', accuracy: true as const, target: 'all' },
  { id: 'spikes', accuracy: true as const, target: 'foeSide' },
  { id: 'lightscreen', accuracy: true as const, target: 'allySide' },
  { id: 'reflect', accuracy: true as const, target: 'allySide' },
  { id: 'safeguard', accuracy: true as const, target: 'allySide' },
];
const withText = (id: number, effect: string) => rows.map(r => r.id === id ? { ...r, moveeffect: { ...r.moveeffect!, moveeffecteffecttexts: [{ ...r.moveeffect!.moveeffecteffecttexts[0]!, effect }] } } : r) as RawShadowMove[];

const build = (input: Partial<Parameters<typeof buildShadowMoves>[0]> = {}) => buildShadowMoves({ rows, values, targets, redactions, moves, ...input });

describe('buildShadowMoves', () => {
  test('builds the 18 moves with PokeAPI values and no-source markers', () => {
    const out = build();
    expect(out).toHaveLength(18);
    expect(out.filter(m => m.category === 'physical')).toHaveLength(5);
    expect(out.filter(m => m.category === 'special')).toHaveLength(7);
    expect(out.filter(m => m.category === 'status')).toHaveLength(6);
    const rush = out[0]!;
    expect(rush).toMatchObject({ id: 'shadow-rush', name: 'Shadow Rush', sourceIds: { pokeapi: 'shadow-rush' }, type: 'shadow', power: 55, accuracy: 100, priority: 0, availability: 'past', introducedIn: 3 });
    expect((rush as Record<string, unknown>).pp).toMatchObject({ missing: 'no-source' });
    expect((rush as Record<string, unknown>).num).toMatchObject({ missing: 'no-source' });
    expect(out.filter(m => m.accuracy === 'always').map(m => m.id).sort()).toEqual(['shadow-hold', 'shadow-shed', 'shadow-sky']);
    expect(used.size).toBeGreaterThan(0);
  });

  test('fails on another move id over 10000', () => {
    expect(() => build({ rows: [{ ...rows[0]!, id: 10019 }] })).toThrow('not a Shadow move');
  });

  test('fails when a null accuracy no longer reads as always', () => {
    expect(() => build({ moves: moves.map(m => ({ ...m, accuracy: 100 })) })).toThrow('null PokeAPI accuracy');
  });

  test('fails when a mapped target is not the strict majority', () => {
    expect(() => build({ moves: moves.map(m => ({ ...m, target: 'self' })) })).toThrow('strict majority');
  });

  describe('with the XD move table', () => {
    const data = fixture<XdCodeData>('xdcode');
    const read = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as unknown;
    const xd = new XdCode(data, FormeMapSchema.parse(read('tables/xd-code-formes.json')), MoveMapSchema.parse(read('tables/xd-code-moves.json')), AbilityMapSchema.parse(read('tables/xd-code-abilities.json')));

    test('fills the number, PP and flags, and the effect fields the effect number gives, and leaves the rest as markers', () => {
      const out = build({ xd });
      const by = (id: string) => out.find(m => m.id === id) as Record<string, unknown>;
      expect(by('shadow-rush')).toMatchObject({ num: 357, pp: 5, power: 55 });
      expect(by('shadow-rush')!.flags).toBeArray();
      expect(by('shadow-rush')!.critRatio).toBe(1);
      expect(by('shadow-rush')!.drain).toBeUndefined();
      expect(by('shadow-fire')!.ailments).toEqual([{ status: 'brn', target: 'target', chance: 10 }]);
      expect(by('shadow-sky')!.critRatio).toMatchObject({ missing: 'no-source' });
      expect(by('shadow-sky')!.pp).toBe(5);
    });

    test('lets the table win and records each disagreement', () => {
      const comparisons: Comparison[] = [];
      const out = build({ xd, comparisons });
      expect(out.find(m => m.id === 'shadow-sky')!.accuracy).toBe(100);
      expect(comparisons.some(c => c.id === 'shadow-sky' && c.fieldPath === 'accuracy' && c.versionGroup === 'xd')).toBe(true);
    });
    describe('with the Bulbapedia Shadow move page', () => {
      const bulbapedia = fixture<BulbapediaData>('bulbapedia').extracts['shadow-moves'] as ShadowExtract;
      const by = (out: ReturnType<typeof build>, id: string) => out.find(m => m.id === id) as Record<string, unknown>;

      test('fills the effect fields of the four moves whose effect number the table cannot read, and gives Shadow End no recoil', () => {
        const out = build({ xd, bulbapedia });
        expect(by(out, 'shadow-end')).toMatchObject({ critRatio: { missing: 'no-source' } });
        expect(by(out, 'shadow-end').recoil).toBeUndefined();
        for (const id of ['shadow-end', 'shadow-sky', 'shadow-shed', 'shadow-half']) {
          const move = by(out, id);
          expect(move.critRatio).toMatchObject({ missing: 'no-source' });
          for (const field of ['statChanges', 'ailments', 'drain', 'heal', 'multihit', 'ohko']) expect(move[field]).toBeUndefined();
        }
        for (const id of ['shadow-sky', 'shadow-shed', 'shadow-half']) expect(by(out, id).recoil).toBeUndefined();
      });

      test("fills Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal, and leaves each on the other moves out", () => {
        const out = build({ xd, bulbapedia });
        expect(by(out, 'shadow-half').hpCut).toEqual([{ target: 'all', fraction: [1, 2], of: 'current' }]);
        expect(by(out, 'shadow-sky').weather).toEqual({ id: 'shadow-sky', turns: 5 });
        expect(by(out, 'shadow-shed').removesScreens).toEqual(['light-screen', 'reflect', 'safeguard']);
        for (const [id, field] of [['shadow-sky', 'hpCut'], ['shadow-shed', 'hpCut'], ['shadow-half', 'weather'], ['shadow-shed', 'weather'], ['shadow-half', 'removesScreens'], ['shadow-sky', 'removesScreens']] as const) expect(by(out, id)[field]).toBeUndefined();
        for (const move of out.filter(m => !['shadow-end', 'shadow-sky', 'shadow-shed', 'shadow-half'].includes(m.id))) for (const field of ['hpCut', 'weather', 'removesScreens']) expect((move as Record<string, unknown>)[field]).toBeUndefined();
      });

      test("fills Shadow End's HP cut as half of its user's current HP, and marks the fields on every move without the page", () => {
        const end = by(build({ xd, bulbapedia }), 'shadow-end');
        expect(end.hpCut).toEqual([{ target: 'user', fraction: [1, 2], of: 'current' }]);
        expect(end.weather).toBeUndefined();
        expect(end.removesScreens).toBeUndefined();
        const without = build({ xd });
        for (const id of ['shadow-end', 'shadow-sky', 'shadow-shed', 'shadow-half']) for (const field of ['hpCut', 'weather', 'removesScreens']) expect(by(without, id)[field]).toMatchObject({ missing: 'no-source' });
        expect(by(without, 'shadow-end').recoil).toMatchObject({ missing: 'no-source' });
      });

      const rush = fixture<BulbapediaData>('bulbapedia').extracts['shadow-rush'] as ShadowRushExtract;
      const noSource = { missing: 'no-source' };
      const almars = [{ key: 'shadowrush', power: 90, accuracy: 100, pp: 5 }];

      test("keeps XD's Shadow Rush at the top level and gives Colosseum its power, HP cost and no effect text", () => {
        const move = by(build({ xd, bulbapedia, rush, almars }), 'shadow-rush');
        expect(move).toMatchObject({ power: 55, history: { colosseum: { power: 90, hpCut: [{ target: 'user', fraction: [1, 16], of: 'max' }], effect: noSource, shortEffect: noSource } } });
        expect(Object.keys(move.history as object)).toEqual(['colosseum']);
        for (const field of ['hpCut', 'recoil', 'drain']) expect(move[field]).toBeUndefined();
        expect(build({ xd, bulbapedia, rush, almars }).filter(m => 'history' in m).map(m => m.id)).toEqual(['shadow-rush']);
        expect(move.flavorText).toEqual([{ text: 'An attack that is so harsh, it also hurts the attacker.', versionGroups: ['colosseum'] }]);
      });

      test('marks the power and cost, and warns, when either Bulbapedia page is missing', () => {
        for (const input of [{ bulbapedia }, { rush }]) {
          const findings: Finding[] = [];
          expect(by(build({ xd, findings, ...input }), 'shadow-rush').history).toMatchObject({ colosseum: { power: noSource, hpCut: noSource } });
          expect(findings.map(f => [f.severity, f.check])).toEqual([['warn', 'shadow:colosseum-rush']]);
        }
        const marked = new Map<string, unknown>([['moves', build({ xd })]]);
        expect(checkOverlaySchemas(marked)).toEqual([]);
        const view = applyOverlay(build({ xd }).find(m => m.id === 'shadow-rush')!, 'colosseum');
        expect(markerHook.run({ output: 'moves', kind: 'move', id: 'shadow-rush', vg: 'colosseum', view }, { records: loadRecordTypes() } as never)).toEqual([]);
      });

      test("fails when the pages or Almar's disagree on Colosseum's Shadow Rush", () => {
        expect(() => build({ xd, bulbapedia, rush: { ...rush, power: 55 }, almars })).toThrow('Shadow Rush page 55');
        expect(() => build({ xd, bulbapedia, rush, almars: [{ key: 'shadowrush', power: 55, accuracy: 100, pp: 5 }] })).toThrow("Almar's 55");
        expect(() => build({ xd, bulbapedia, rush, almars: [] })).toThrow("Almar's no row");
        const free = { ...bulbapedia, 'colosseum/shadow-rush': { ...bulbapedia['colosseum/shadow-rush']!, recoil: undefined } };
        expect(() => build({ xd, bulbapedia: free, rush, almars })).toThrow('cost to its user');
        const { 'xd/shadow-rush': _, ...noXd } = bulbapedia;
        expect(() => build({ xd, bulbapedia: noXd, rush, almars })).toThrow('shadow-rush has no XD row');
      });

      test("takes Shadow End's HP loss from PokeAPI's text, and fails when the text gives another loss, none, or a recoil of damage dealt", () => {
        const ids = Object.fromEntries(rows.map(r => [r.movenames[0]!.name, r.id]));
        const end = (effect: string) => build({ xd, bulbapedia, rows: withText(ids['Shadow End']!, effect) });
        expect(by(end('Inflicts regular damage.  User takes 1/2 of its current HP in recoil.'), 'shadow-end').hpCut).toEqual([{ target: 'user', fraction: [1, 2], of: 'current' }]);
        expect(() => end('Inflicts regular damage.  User takes 1/4 of its max HP in recoil.')).toThrow('half of its current HP');
        expect(() => end('Inflicts regular damage.')).toThrow('HP cut');
        expect(() => end('Inflicts regular damage.  User takes 1/4 the damage it inflicts in recoil.')).toThrow('HP cut');
      });

      test("fails when PokeAPI's effect text disagrees with the page on the HP cut, the weather or the screens", () => {
        const text = (id: number) => rows.find(r => r.id === id)!.moveeffect!.moveeffecteffecttexts[0]!.effect;
        const ids = Object.fromEntries(rows.map(r => [r.movenames[0]!.name, r.id]));
        expect(() => build({ xd, bulbapedia, rows: withText(ids['Shadow Half']!, 'Inflicts regular damage.') })).toThrow('HP cut');
        expect(() => build({ xd, bulbapedia, rows: withText(ids['Shadow Sky']!, text(ids['Shadow Sky']!)!.replace('five', 'three')) })).toThrow('weather');
        expect(() => build({ xd, bulbapedia, rows: withText(ids['Shadow Shed']!, 'Inflicts regular damage.') })).toThrow('screen removal');
        expect(() => build({ xd, bulbapedia, rows: withText(ids['Shadow Shed']!, 'Removes the effects of Reflect and Mist.') })).toThrow('not a Generation 3 move');
      });

      test('leaves Shadow Mist with the table reading, which the sentence agrees with', () => {
        expect(by(build({ xd, bulbapedia }), 'shadow-mist').statChanges).toEqual([{ stat: 'evasion', stages: -2, target: 'target' }]);
      });

      test('changes nothing for the moves the table reads, and nothing without the page', () => {
        const withPage = build({ xd, bulbapedia });
        const without = build({ xd });
        expect(withPage.filter(m => !['shadow-end', 'shadow-sky', 'shadow-shed', 'shadow-half'].includes(m.id))).toEqual(without.filter(m => !['shadow-end', 'shadow-sky', 'shadow-shed', 'shadow-half'].includes(m.id)));
        expect(by(without, 'shadow-half').critRatio).toMatchObject({ missing: 'no-source' });
      });

      test('fails when the page disagrees with the table on a move whose effect number is read', () => {
        const wrong = { ...bulbapedia, 'xd/shadow-down': { ...bulbapedia['xd/shadow-down']!, statChanges: [{ stat: 'def', stages: -1 }] } };
        expect(() => build({ xd, bulbapedia: wrong })).toThrow('disagrees with the XD table');
        const other = { ...bulbapedia, 'xd/shadow-bolt': { ...bulbapedia['xd/shadow-bolt']!, power: 99 } };
        expect(() => build({ xd, bulbapedia: other })).toThrow('power 99');
      });
    });
  });
});
