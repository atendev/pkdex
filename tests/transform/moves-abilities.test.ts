import { describe, expect, test } from 'bun:test';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildAbilities } from '../../scripts/build/abilities';
import { buildMoves } from '../../scripts/build/moves';
import { MOVE_INTRODUCED_IN } from '../../scripts/build/lib/moveIntroducedIn';
import { loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { checkUniquePokeapiIds } from '../../scripts/ids/sourceIds.ts';
import { ExceptionSet } from '../../scripts/pipeline/exceptions';
import { TextRedactions } from '../../scripts/pipeline/redactions';
import { AbilitySchema, MoveSchema } from '../../scripts/schema/moves.ts';
import names from '../fixtures/sources/pokeapi-move-ability-names.json';

const cw = await loadCrosswalk('crosswalk/crosswalk.json');
const redactionsOf = (...keys: string[]) =>
  new TextRedactions(new ExceptionSet('text-redactions', keys.map(key => ({ key, reason: 'test', added: '2026-12-02' }))));
// Ids over 10000 are Shadow moves, which buildShadowMoves handles (spec 9.2).
const standardRows = names.moves.filter(r => r.id <= 10000);
const moves = buildMoves(standardRows, cw, redactionsOf());
const abilities = buildAbilities(names.abilities, cw, redactionsOf());
const M = Object.values(moves);
const A = Object.values(abilities);

const GOLDEN_MOVES = ['vise-grip', 'flamethrower', 'swords-dance', 'moonblast', 'thunder-fang', 'hidden-power', 'breakneck-blitz', 'catastropika', 'max-flare', 'g-max-wildfire', 'struggle', 'sheer-cold', 'take-down', 'recover', 'double-slap', 'draining-kiss', 'beat-up', 'nihil-light'];
const GOLDEN_ABILITIES = ['stench', 'embody-aspect-teal', 'embody-aspect-wellspring', 'minds-eye', 'orichalcum-pulse'];
const golden = (file: string, ids: string[], records: Record<string, unknown>) => {
  const path = `tests/golden/${file}.json`;
  const missing = ids.filter(id => records[id] === undefined);
  if (missing.length > 0) throw new Error(`golden ids not built: ${missing.join(', ')}`);
  const actual = Object.fromEntries(ids.map(id => [id, records[id]]));
  // The builders give the snapshot. Later steps add these fields, and the build gate checks them, so an update keeps them.
  const later = ['history', 'flavorText', 'contests'];
  const read = () => JSON.parse(readFileSync(path, 'utf8')) as Record<string, Record<string, unknown>>;
  const pick = (record: Record<string, unknown>, keep: boolean) => Object.fromEntries(Object.entries(record).filter(([key]) => later.includes(key) === keep));
  if (process.env.UPDATE_GOLDEN) {
    const old = read();
    const next = Object.fromEntries(ids.map(id => [id, { ...(actual[id] as object), ...pick(old[id] ?? {}, true) }]));
    writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`);
  }
  return { actual, expected: Object.fromEntries(Object.entries(read()).map(([id, record]) => [id, pick(record, false)])) };
};

describe('moves', () => {
  test('ships every non-CAP @pkmn move once: 951 entries less 16 Hidden Power variants', () => {
    expect(M).toHaveLength(935);
    expect(Object.keys(moves)).toEqual(Object.keys(moves).sort());
    expect(moves['hidden-power']!.sourceIds.showdown).toBe('hiddenpower');
  });

  test('every record passes its schema and the IDs are unique per source', () => {
    for (const m of M) expect(() => MoveSchema.parse(m)).not.toThrow();
    expect(checkUniquePokeapiIds('move', M)).toEqual([]);
  });

  test('crosswalk: vice-grip maps, Z-move pairs merge to the physical row, Shadow moves drop', () => {
    expect(moves['vise-grip']!.sourceIds.pokeapi).toBe('vice-grip');
    expect(moves['breakneck-blitz']!.sourceIds.pokeapi).toBe('breakneck-blitz--physical');
    expect(M.filter(m => m.sourceIds.pokeapi === undefined)).toHaveLength(33);
    expect(M.filter(m => m.sourceIds.pokeapi === undefined).every(m => m.gimmick === 'max' && m.id.startsWith('g-max-'))).toBe(true);
  });

  test('availability follows isNonstandard', () => {
    const count = (a: string) => M.filter(m => m.availability === a).length;
    expect([count('standard'), count('past'), count('lgpe'), count('unobtainable'), count('future')]).toEqual([685, 224, 13, 12, 1]);
  });

  test('power is absent on status, zero-power, Max, G-Max and generic Z moves, and nowhere else', () => {
    expect(M.filter(m => m.category === 'status' && m.power !== undefined)).toEqual([]);
    const noPower = M.filter(m => m.category !== 'status' && m.power === undefined);
    expect(noPower).toHaveLength(112);
    expect(noPower.filter(m => m.gimmick === 'max')).toHaveLength(51);
    const zNoPower = noPower.filter(m => m.gimmick === 'z');
    expect(zNoPower).toHaveLength(19);
    expect(zNoPower.filter(m => m.id !== 'guardian-of-alola')).toHaveLength(18);
    expect(noPower.filter(m => !m.gimmick)).toHaveLength(42);
    expect(M.every(m => m.power === undefined || m.power > 0)).toBe(true);
    expect(moves['beat-up']!.power).toBeUndefined();
    expect(moves['catastropika']!.power).toBe(210);
  });

  test('gimmick fields: 35 Z with a crystal, 52 Max of which 33 G-Max with a forme, none carry zMove or maxMove', () => {
    expect(M.filter(m => m.gimmick === 'z')).toHaveLength(35);
    expect(M.filter(m => m.zCrystal)).toHaveLength(35);
    expect(M.filter(m => m.gimmick === 'max')).toHaveLength(52);
    expect(M.filter(m => m.gmaxForme)).toHaveLength(33);
    expect(M.filter(m => m.gimmick && (m.zMove || m.maxMove))).toEqual([]);
    expect(moves['g-max-wildfire']!.gmaxForme).toBe('charizard-gmax');
    expect(moves['catastropika']!.zCrystal).toBe('pikanium-z');
  });

  test('maxMove: Max Guard for status, the type-matched Max move for damaging, every damaging move but Struggle', () => {
    const withMax = M.filter(m => m.maxMove);
    expect(withMax.filter(m => m.maxMove!.move === 'max-guard').every(m => m.category === 'status')).toBe(true);
    expect(withMax.filter(m => m.category === 'status')).toHaveLength(M.filter(m => m.category === 'status' && !m.gimmick).length);
    expect(withMax.filter(m => m.maxMove!.power !== undefined)).toHaveLength(578);
    expect(M.filter(m => !m.gimmick && m.category !== 'status' && !m.maxMove).map(m => m.id)).toEqual(['struggle']);
    expect(moves['flamethrower']!.maxMove).toEqual({ power: 130, move: 'max-flare' });
  });

  test('statChanges read self and secondary boosts; ailments read status and volatileStatus', () => {
    expect(moves['swords-dance']!.statChanges).toEqual([{ stat: 'atk', stages: 2, target: 'user' }]);
    expect(moves['moonblast']!.statChanges).toEqual([{ stat: 'spa', stages: -1, target: 'target', chance: 30 }]);
    expect(moves['thunder-fang']!.ailments).toEqual([{ status: 'par', target: 'target', chance: 10 }, { volatile: 'flinch', target: 'target', chance: 10 }]);
  });

  test('raw flags, accuracy and fractions', () => {
    expect(moves['flamethrower']!.flags).toEqual(['metronome', 'mirror', 'protect']);
    expect(moves['swords-dance']!.accuracy).toBe('always');
    expect(moves['take-down']!.recoil).toEqual([1, 4]);
    expect(moves['draining-kiss']!.drain).toEqual([3, 4]);
    expect(moves['sheer-cold']!.ohko).toBe(true);
  });

  test('builds are deterministic', () => {
    expect(JSON.stringify(buildMoves(standardRows, cw, redactionsOf()))).toBe(JSON.stringify(moves));
  });

  test('golden records', () => {
    const { actual, expected } = golden('moves', GOLDEN_MOVES, moves);
    expect(actual).toEqual(expected);
  });
});

describe('abilities', () => {
  test('numbers come from PokeAPI where @pkmn repeats one (spec Appendix A row 90)', () => {
    expect([abilities['tablets-of-ruin']!.num, abilities['beads-of-ruin']!.num]).toEqual([286, 287]);
  });

  test('ships the 318 non-CAP @pkmn abilities, eight of them Future', () => {
    expect(A).toHaveLength(318);
    expect(A.filter(a => a.availability === 'future')).toHaveLength(8);
    expect(Object.keys(abilities)).toEqual(Object.keys(abilities).sort());
    for (const a of A) expect(() => AbilitySchema.parse(a)).not.toThrow();
  });

  test('Embody Aspect splits into four records that share one PokeAPI name; Conquest rows drop', () => {
    const embody = A.filter(a => a.id.startsWith('embody-aspect-'));
    expect(embody).toHaveLength(4);
    expect(embody.every(a => a.sourceIds.pokeapi === 'embody-aspect')).toBe(true);
    expect(checkUniquePokeapiIds('ability', A, new Set(embody.map(a => a.id)))).toEqual([]);
    expect(A.every(a => a.sourceIds.pokeapi !== undefined)).toBe(true);
    expect(abilities['aura-guard']!.sourceIds).toEqual({ showdown: 'auraguard', pokeapi: 'aura-guard' });
    expect(abilities['special-order']!.sourceIds).toEqual({ showdown: 'specialorder', pokeapi: 'special-order' });
  });

  test('golden records', () => {
    const { actual, expected } = golden('abilities', GOLDEN_ABILITIES, abilities);
    expect(actual).toEqual(expected);
  });
});

describe('crosswalk and redactions', () => {
  test('an unmatched PokeAPI row fails the build', () => {
    expect(() => buildMoves([...standardRows, { id: 99999 - 90000, name: 'not-a-move' }], cw, redactionsOf())).toThrow(/not-a-move/);
  });

  test('a redaction drops the named field only', () => {
    const redacted = buildMoves(standardRows, cw, redactionsOf('move:flamethrower:effect'));
    expect(redacted['flamethrower']!.effect).toBeUndefined();
    expect(redacted['flamethrower']!.shortEffect).toBe(moves['flamethrower']!.shortEffect);
    expect(buildAbilities(names.abilities, cw, redactionsOf('ability:stench:shortEffect'))['stench']!.shortEffect).toBeUndefined();
  });

  test('a stale own-type entry throws, other types are left to their steps', () => {
    expect(() => buildMoves(standardRows, cw, redactionsOf('move:no-such-move:effect'))).toThrow(/move:no-such-move:effect/);
    expect(() => buildMoves(standardRows, cw, redactionsOf('move:nihil-light:effect'))).toThrow(/nihil-light/);
    expect(() => buildAbilities(names.abilities, cw, redactionsOf('ability:stench:flags'))).toThrow(/stench:flags/);
    expect(() => buildMoves(standardRows, cw, redactionsOf('item:master-ball:effect'))).not.toThrow();
  });

  describe('introducedIn table (tables/move-introduced-in.json)', () => {
    const listed = MOVE_INTRODUCED_IN.flatMap(e => e.moves);
    test('the 24 Legends: Arceus moves ship generation 8, not the number-derived 9', () => {
      expect(listed.length).toBe(24);
      for (const id of listed) expect(moves[id]?.introducedIn, id).toBe(8);
      expect(moves['barb-barrage']?.introducedIn).toBe(8);
      expect(moves['bleakwind-storm']?.introducedIn).toBe(8);
      expect(moves['esper-wing']?.introducedIn).toBe(8);
    });
    test('exactly the listed moves are generation 8 among numbers 827 to 850', () => {
      const changed = Object.values(moves).filter(m => m.introducedIn === 8 && m.num >= 827 && m.num <= 850).map(m => m.id).sort();
      expect(changed).toEqual([...listed].sort());
    });
    test('an entry @pkmn already agrees with is stale', () => {
      expect(() => buildMoves(standardRows, cw, redactionsOf(), [{ introducedIn: 1, moves: ['pound'], source: 'test' }])).toThrow(/already gives/);
    });
    test('an entry for no move, a repeated move or a missing source throws', () => {
      expect(() => buildMoves(standardRows, cw, redactionsOf(), [{ introducedIn: 8, moves: ['not-a-move'], source: 'test' }])).toThrow(/not a move/);
      expect(() => buildMoves(standardRows, cw, redactionsOf(), [{ introducedIn: 8, moves: ['dire-claw', 'dire-claw'], source: 'test' }])).toThrow(/twice/);
      expect(() => buildMoves(standardRows, cw, redactionsOf(), [{ introducedIn: 8, moves: ['dire-claw'], source: ' ' }])).toThrow(/no source/);
    });
  });
});
