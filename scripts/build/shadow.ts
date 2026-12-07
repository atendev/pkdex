import { Dex } from '@pkmn/dex';
import { SHADOW_TYPE_ID } from '../history/chart.ts';
import { marker } from '../history/markers.ts';
import type { TargetRow } from '../history/targets.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import type { RawMoveValues, RawShadowMove } from '../pipeline/rawTypes';
import type { TextRedactions } from '../pipeline/redactions';

/** PokeAPI ids of the Shadow moves. Any other move id over 10000 fails the build (spec 9.2). */
const FIRST_SHADOW_ID = 10001;
const LAST_SHADOW_ID = 10018;

/** The move fields no source supplies for a Shadow move (spec 9.2). */
export const SHADOW_MISSING_FIELDS = ['num', 'pp', 'flags', 'critRatio', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko'] as const;

export interface PkmnMoveValue {
  id: string;
  accuracy: number | true;
  target: string;
}

const gen3Moves = (): PkmnMoveValue[] => Dex.forGen(3).moves.all()
  .filter(m => m.exists && m.gen <= 3 && m.isNonstandard !== 'CAP' && !m.placeholderFor)
  .map(m => ({ id: m.id, accuracy: m.accuracy, target: m.target }));

/** Moves both sources have, matched on the `@pkmn` ID (the PokeAPI name without hyphens). */
const shared = (values: readonly RawMoveValues[], moves: readonly PkmnMoveValue[]) => {
  const byId = new Map(moves.map(m => [m.id, m]));
  return values.flatMap(v => {
    const pkmn = byId.get(v.name.replaceAll('-', ''));
    return pkmn ? [{ pokeapi: v, pkmn }] : [];
  });
};

const strictMajority = (matches: number, total: number) => matches * 2 > total;

export interface ShadowMoveInput {
  rows: readonly RawShadowMove[];
  values: readonly RawMoveValues[];
  targets: readonly TargetRow[];
  redactions: TextRedactions;
  /** `@pkmn`'s Generation 3 moves. */
  moves?: readonly PkmnMoveValue[];
}

/**
 * The Shadow move records, with PokeAPI values at the top level and a `no-source` marker for each field no source supplies.
 * Throws when a PokeAPI row over id 10000 is not a Shadow move, and when the reading of a null accuracy or a mapped target
 * is not what most moves both sources have in Generation 3 say.
 */
export function buildShadowMoves({ rows, values, targets, redactions, moves = gen3Moves() }: ShadowMoveInput) {
  const both = shared(values, moves);
  const nulls = both.filter(m => m.pokeapi.accuracy === null);
  if (!strictMajority(nulls.filter(m => m.pkmn.accuracy === true).length, nulls.length)) {
    throw new Error('a null PokeAPI accuracy no longer reads as "always" on most moves both sources have');
  }
  const mapped = new Map<string, string>();
  const targetOf = (pokeapi: string): string => {
    const held = mapped.get(pokeapi);
    if (held) return held;
    const row = targets.find(t => t.pokeapi === pokeapi);
    if (!row) throw new Error(`no pokeapi-move-targets row maps "${pokeapi}"`);
    const same = both.filter(m => m.pokeapi.movetarget?.name === pokeapi);
    const agree = same.filter(m => m.pkmn.target === row.pkmn).length;
    if (!strictMajority(agree, same.length)) throw new Error(`pokeapi-move-targets "${pokeapi}": ${row.pkmn} is ${agree} of ${same.length} in Generation 3, not a strict majority`);
    mapped.set(pokeapi, row.pkmn);
    return row.pkmn;
  };

  return [...rows].sort((a, b) => a.id - b.id).map(row => {
    if (row.id < FIRST_SHADOW_ID || row.id > LAST_SHADOW_ID || row.type.name !== SHADOW_TYPE_ID) {
      throw new Error(`PokeAPI move ${row.name} (id ${row.id}) is over 10000 and is not a Shadow move`);
    }
    const name = row.movenames[0]?.name;
    const category = row.movedamageclass?.name;
    const target = row.movetarget?.name;
    if (!name || !category || !target || row.priority === null) throw new Error(`Shadow move ${row.name}: PokeAPI lacks its name, damage class, target or priority`);
    const id = toId(name);
    const prose = row.moveeffect?.moveeffecteffecttexts[0];
    const effect = redactions.text('move', id, 'effect', prose?.effect);
    const shortEffect = redactions.text('move', id, 'shortEffect', prose?.short_effect);
    const missing = Object.fromEntries(SHADOW_MISSING_FIELDS.map(field => [field, marker('no-source')])) as Record<(typeof SHADOW_MISSING_FIELDS)[number], ReturnType<typeof marker>>;
    return {
      id,
      name,
      sourceIds: sourceIds(undefined, row.name),
      introducedIn: row.generation_id,
      availability: 'past' as const,
      type: SHADOW_TYPE_ID,
      category,
      ...(row.power === null ? {} : { power: row.power }),
      accuracy: row.accuracy ?? ('always' as const),
      priority: row.priority,
      target: targetOf(target),
      ...(effect ? { effect } : {}),
      ...(shortEffect ? { shortEffect } : {}),
      ...missing,
    };
  });
}
