import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { bulbapediaEffects, checkBulbapediaShadow, extractShadowMoves, readSentence, type ShadowExtract } from '../../scripts/history/bulbapediaShadow';
import { proseProblems, type BulbapediaData } from '../../scripts/history/bulbapediaSource';
import { AbilityMapSchema, effectFields, FormeMapSchema, MoveMapSchema, XdCode } from '../../scripts/history/xdCode';
import type { XdCodeData } from '../../scripts/history/xdCodeSource';

const fixture = <T>(name: string): T => JSON.parse(gunzipSync(readFileSync(`tests/fixtures/pipeline/${name}.json.gz`)).toString('utf-8')) as T;
const read = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as unknown;
const extract = fixture<BulbapediaData>('bulbapedia').extracts['shadow-moves'] as ShadowExtract;
const xd = new XdCode(fixture<XdCodeData>('xdcode'), FormeMapSchema.parse(read('tables/xd-code-formes.json')), MoveMapSchema.parse(read('tables/xd-code-moves.json')), AbilityMapSchema.parse(read('tables/xd-code-abilities.json')));

const NAMES = ['Rush', 'Blast', 'Blitz', 'Bolt', 'Break', 'Chill', 'Down', 'End', 'Fire', 'Half', 'Hold', 'Mist', 'Panic', 'Rave', 'Shed', 'Sky', 'Storm', 'Wave'];
/** 19 rows with sentences of the page's phrases and no others, so no page text is kept in the test. */
const page = (override: Record<string, string> = {}) => ['{{movelist/shadow|Colosseum|Shadow Rush|Physical|90|100|anyadjacent|hurts the attacker}}',
  ...NAMES.map(n => `{{movelist/shadow|XD|Shadow ${n}|${n === 'Half' ? 'Status|—' : 'Physical|50'}|100|anyadjacent|${override[n] ?? 'plain'}}}`)].join('\n');

describe('readSentence', () => {
  test('reads the phrases of the Shadow moves and nothing else', () => {
    expect(readSentence("sharply cuts the foe's Defense.")).toEqual({ statChanges: [{ stat: 'def', stages: -2 }] });
    expect(readSentence("A shadowy aura sharply cuts the foe's evasiveness.")).toEqual({ statChanges: [{ stat: 'evasion', stages: -2 }] });
    expect(readSentence('that may paralyze.')).toEqual({ ailments: [{ status: 'par' }] });
    expect(readSentence('that may freeze.')).toEqual({ ailments: [{ status: 'frz' }] });
    expect(readSentence('that may inflict a burn.')).toEqual({ ailments: [{ status: 'brn' }] });
    expect(readSentence('to cause a confuse condition.')).toEqual({ ailments: [{ volatile: 'confusion' }] });
    expect(readSentence('that also rebounds on the user.')).toEqual({ recoil: true });
    expect(readSentence("cuts everyone's HP by half.")).toEqual({ hpCut: [1, 2] });
    expect(readSentence('Darkness hurts all for 5 turns. ')).toEqual({ turns: 5 });
    expect(readSentence('The opponent Pokémon cannot escape.')).toEqual({});
  });

  test("fails on a stat it has no id for", () => {
    expect(() => readSentence("sharply cuts the foe's luck.")).toThrow('no stat');
  });
});

describe('extractShadowMoves', () => {
  test('reads 19 rows keyed by game and move id, with numbers and join keys only', () => {
    const out = extractShadowMoves(page({ End: 'rebounds on the user', Mist: "sharply cuts the foe's evasiveness" }), 'test');
    expect(Object.keys(out)).toHaveLength(19);
    expect(out['colosseum/shadow-rush']).toEqual({ game: 'colosseum', power: 90, accuracy: 100, recoil: true });
    expect(out['xd/shadow-half']).toEqual({ game: 'xd', power: null, accuracy: 100 });
    expect(out['xd/shadow-end']).toMatchObject({ power: 50, recoil: true });
    expect(proseProblems(out)).toEqual([]);
  });

  test('fails on another game, a missing row, a repeated row or a non-numeric column', () => {
    expect(() => extractShadowMoves(page().replace('|XD|Shadow Sky', '|Gale|Shadow Sky'), 'test')).toThrow('unexpected shape');
    expect(() => extractShadowMoves(page().replace(/\{\{movelist\/shadow\|XD\|Shadow Sky.*\n/, ''), 'test')).toThrow('expected 19');
    expect(() => extractShadowMoves(page().replace('Shadow Sky', 'Shadow Wave'), 'test')).toThrow('listed twice');
    expect(() => extractShadowMoves(page().replace('|Shadow Sky|Physical|50|100', '|Shadow Sky|Physical|x|100'), 'test')).toThrow('numeric');
    expect(() => extractShadowMoves(page().replace('|Shadow Sky|Physical|50|100', '|Shadow Sky|Physical|50| '), 'test')).toThrow('numeric');
  });
});

describe('the pinned extract', () => {
  test('holds the 18 Shadow moves of XD and the Colosseum Shadow Rush, and no prose', () => {
    expect(Object.keys(extract).filter(k => k.startsWith('xd/'))).toHaveLength(18);
    expect(extract['colosseum/shadow-rush']).toMatchObject({ power: 90, recoil: true });
    expect(proseProblems(extract)).toEqual([]);
  });

  test('gives each of the five moves with no ordinary effect number the fields its sentence supports', () => {
    expect(extract['xd/shadow-mist']).toMatchObject({ statChanges: [{ stat: 'evasion', stages: -2 }] });
    expect(extract['xd/shadow-end']).toMatchObject({ recoil: true });
    expect(extract['xd/shadow-half']).toMatchObject({ hpCut: [1, 2] });
    expect(extract['xd/shadow-sky']).toMatchObject({ turns: 5 });
    expect(extract['xd/shadow-shed']).toEqual({ game: 'xd', power: null, accuracy: 100 });
    expect(bulbapediaEffects(extract['xd/shadow-end']!)).toEqual({ unnumberedRecoil: true });
    expect(bulbapediaEffects(extract['xd/shadow-half']!)).toEqual({ unnumberedRecoil: false });
  });

  test('agrees with the XD table on the power and accuracy of all 18 moves, and on the effects of the 14 whose effect number is read', () => {
    const reads = new Map<string, Parameters<typeof checkBulbapediaShadow>[1] extends ReadonlyMap<string, infer T> ? T : never>();
    for (const key of Object.keys(extract).filter(k => k.startsWith('xd/'))) {
      const id = key.slice(3);
      const table = xd.move(id);
      if (table) reads.set(id, { fields: effectFields(table, xd.harshlyLowers), power: table.power, accuracy: table.accuracy });
    }
    expect(reads.size).toBe(18);
    expect([...reads.values()].filter(r => r.fields)).toHaveLength(14);
    expect(reads.get('shadow-mist')!.fields).toBeDefined();
    expect(['shadow-end', 'shadow-sky', 'shadow-shed', 'shadow-half'].filter(id => reads.get(id)!.fields)).toEqual([]);
    expect(checkBulbapediaShadow(extract, reads)).toEqual([]);
  });

  test('reports a move the sentence reads differently from the table', () => {
    const table = { fields: { critRatio: 1 }, power: null, accuracy: 100 };
    expect(checkBulbapediaShadow(extract, new Map([['shadow-mist', table]]))).toHaveLength(1);
    expect(checkBulbapediaShadow(extract, new Map([['shadow-sky', { power: 5, accuracy: 100 }]]))).toEqual(['shadow-sky: Bulbapedia gives power null and accuracy 100, the table 5 and 100']);
    expect(checkBulbapediaShadow(extract, new Map([['shadow-nope', table]]))).toEqual(['shadow-nope has no XD row on the Bulbapedia page']);
    expect(checkBulbapediaShadow(extract, new Map([['shadow-end', { ...table, power: 120, accuracy: 60 }]]))).toEqual(['shadow-end reads a recoil, HP cut or duration from Bulbapedia, and the table gives none']);
  });
});
