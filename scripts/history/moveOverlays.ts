import { isDeepStrictEqual } from 'node:util';
import type { Move as PkmnMove } from '@pkmn/dex';
import { moveEffectFields } from '../build/moves.ts';
import type { Move } from '../schema/moves.ts';
import { loadBase } from './base.ts';
import { marker } from './markers.ts';
import { PKMN_MODS } from './mods.ts';

/** Mod keys that Showdown blanks because its code applies the effect instead, so the generation's value stands. */
const MOVED_TO_CODE: Readonly<Record<string, readonly string[]>> = { 'champions:curse': ['volatileStatus'] };

/** The effect fields of a move in one group: the generation's `@pkmn` entry with the group's mod laid over it. */
export function pkmnMoveEffects(record: Pick<Move, 'introducedIn' | 'sourceIds'>, generation: number, versionGroup: string) {
  const showdown = record.sourceIds.showdown;
  const move = showdown && record.introducedIn <= generation ? loadBase(generation).move(showdown) : undefined;
  if (!move) return undefined;
  const held = PKMN_MODS[versionGroup]?.data.Moves?.[showdown!];
  if (!held) return moveEffectFields(move);
  const blanked = MOVED_TO_CODE[`${versionGroup}:${showdown}`] ?? [];
  const entry = Object.fromEntries(Object.entries(held).filter(([key]) => !blanked.includes(key))) as { secondary?: unknown; secondaries?: unknown };
  const secondaries = 'secondaries' in entry ? entry.secondaries
    : 'secondary' in entry ? (entry.secondary ? [entry.secondary] : null)
    : (move as { secondaries?: unknown }).secondaries;
  return moveEffectFields({ ...move, ...entry, secondaries } as unknown as PkmnMove);
}

/** Move history fields, in record order. */
export const MOVE_HISTORY_FIELDS = [
  'type', 'category', 'power', 'accuracy', 'pp', 'priority', 'target', 'critRatio', 'flags', 'effect', 'shortEffect',
  'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko',
] as const;
export type MoveHistoryField = (typeof MOVE_HISTORY_FIELDS)[number];

/** Fields the resolver gives. The rest come from the group's `@pkmn` move entry. */
const RESOLVED: ReadonlySet<MoveHistoryField> = new Set(['type', 'category', 'power', 'accuracy', 'pp', 'priority', 'target']);

/** Side games known to differ from their generation, with no source for these fields (spec 2.1 rule 5). */
export const UNSOURCED_MOVE_GROUPS: ReadonlySet<string> = new Set(['legends-arceus', 'legends-za', 'mega-dimension']);
export const UNSOURCED_MOVE_FIELDS: ReadonlySet<MoveHistoryField> = new Set([
  'power', 'accuracy', 'pp', 'critRatio', 'effect', 'shortEffect', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko',
]);
/** Growth's type differs in Z-A and no source gives it. */
const UNSOURCED_PLACES: ReadonlySet<string> = new Set(['growth:type:legends-za', 'growth:type:mega-dimension']);

export const unsourcedMoveValue = (id: string, field: MoveHistoryField, versionGroup: string): boolean =>
  (UNSOURCED_MOVE_GROUPS.has(versionGroup) && UNSOURCED_MOVE_FIELDS.has(field)) || UNSOURCED_PLACES.has(`${id}:${field}:${versionGroup}`);

interface Roster { present?: readonly string[]; unknown?: readonly string[] }

export interface MoveHistoryInput {
  moves: Readonly<Record<string, Move>>;
  /** In `version-groups.json` order. */
  groups: readonly string[];
  /** `presence/{vg}.json`. A group with no `moves` key reads every move as unknown. */
  rosters: Readonly<Record<string, { moves?: Roster }>>;
  /** `resolveHistory(...).values.move`: by move, then group. A `null` power is no power. */
  resolved: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>> | undefined;
  /** The other history fields as `@pkmn` holds them in the group, or undefined when it holds no entry. */
  effects(id: string, versionGroup: string): Readonly<Record<string, unknown>> | undefined;
  /** True for a text a redaction removes, which then appears in no overlay. */
  redacted(id: string, field: MoveHistoryField): boolean;
}

/**
 * Writes each move's `history`: per version group where the move is present or unknown, the fields that differ from the
 * snapshot, in record order. A value no source supplies holds `no-source`, and an optional field the snapshot has with
 * no value there holds `none-in-this-game` (spec 10.1).
 */
export function buildMoveHistory({ moves, groups, rosters, resolved, effects, redacted }: MoveHistoryInput): Record<string, Move> {
  const listed = new Map(groups.map(g => {
    const roster = rosters[g]?.moves;
    return [g, roster && new Set([...(roster.present ?? []), ...(roster.unknown ?? [])])];
  }));
  const out: Record<string, Move> = {};
  for (const [id, move] of Object.entries(moves)) {
    if (move.type === 'shadow') { out[id] = move; continue; }
    const snapshot = move as unknown as Record<string, unknown>;
    const history: Record<string, Record<string, unknown>> = {};
    for (const group of groups) {
      const ids = listed.get(group);
      if (ids && !ids.has(id)) continue;
      const values = resolved?.[id]?.[group];
      const held = effects(id, group);
      if (!values && !held) continue;
      const overlay: Record<string, unknown> = {};
      for (const field of MOVE_HISTORY_FIELDS) {
        if (redacted(id, field)) continue;
        if (unsourcedMoveValue(id, field, group)) { overlay[field] = marker('no-source'); continue; }
        const source = RESOLVED.has(field) ? values : held;
        if (!source) continue;
        const value = source[field] ?? undefined;
        if (value === undefined) {
          if (snapshot[field] !== undefined) overlay[field] = marker('none-in-this-game');
        } else if (!isDeepStrictEqual(value, snapshot[field])) overlay[field] = value;
      }
      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    out[id] = Object.keys(history).length === 0 ? move : { ...move, history } as Move;
  }
  return out;
}
