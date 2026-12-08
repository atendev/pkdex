import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { buildShadowMoves } from '../../scripts/build/shadow';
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
];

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
    expect(rush.pp).toMatchObject({ missing: 'no-source' });
    expect(rush.num).toMatchObject({ missing: 'no-source' });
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
});
