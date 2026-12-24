import { isDeepStrictEqual } from 'node:util';
import { isMissing } from '../../src/missing.ts';
import type { Move } from '../schema/moves.ts';
import type { Finding } from '../pipeline/report.ts';
import { ARCEUS_MOVE_PAGES, styleValues, type ArceusMovePageRow, type ShippedEffects } from './arceusNumbers.ts';
import type { BulbapediaData } from './bulbapediaSource.ts';
import { marker } from './markers.ts';
import type { SettledFields } from './resolve.ts';
import { SEREBII_GROUP, type Serebii } from './serebii.ts';
import { squash } from './serebiiSource.ts';
import { DUMP_AND_PAGE_FIELDS, MOVE_HISTORY_FIELDS, type MoveHistoryField } from './settleMoves.ts';

export interface MoveHistoryInput {
  moves: Readonly<Record<string, Move>>;
  /** In `version-groups.json` order. */
  groups: readonly string[];
  /** `resolveHistory(...).values.move`: by move, then group. No entry writes no overlay for the group. */
  resolved: Readonly<Record<string, Readonly<Record<string, SettledFields>>>> | undefined;
  /** True for a text a redaction removes, which then appears in no overlay. */
  redacted(id: string, field: MoveHistoryField): boolean;
  /** Serebii's Legends: Arceus pages, whose effect rows the style values are checked against. */
  serebii?: Serebii;
  /** Bulbapedia's Legends: Arceus move pages, which state the styles' effect values. */
  bulbapedia?: BulbapediaData;
  /** Told each Agile, Strong or turns value a move page states that the build leaves out, with why (ticket 183). */
  onArceusStyleOmitted?(id: string, value: string): void;
}

/**
 * Writes each move's `history`: per version group with settled values, the fields that differ from the snapshot, in
 * record order. An optional field the snapshot has with no value there holds `none-in-this-game` (spec 10.1).
 */
export function buildMoveHistory({ moves, groups, resolved, redacted, serebii, bulbapedia, onArceusStyleOmitted }: MoveHistoryInput): Record<string, Move> {
  const movePages = new Map((bulbapedia?.extracts[ARCEUS_MOVE_PAGES] as ArceusMovePageRow[] | undefined ?? []).map(r => [r.key, r] as const));
  const out: Record<string, Move> = {};
  for (const [id, move] of Object.entries(moves)) {
    const snapshot = move as unknown as Record<string, unknown>;
    if (move.type === 'shadow') {
      out[id] = move;
      continue;
    }
    const history: Record<string, Record<string, unknown>> = {};
    for (const group of groups) {
      const settled = resolved?.[id]?.[group];
      if (!settled) continue;
      const page = group === SEREBII_GROUP ? movePages.get(squash(id)) : undefined;
      const overlay: Record<string, unknown> = {};
      for (const field of MOVE_HISTORY_FIELDS) {
        if (redacted(id, field)) continue;
        const spoke = settled[field];
        if (!spoke) continue;
        if (DUMP_AND_PAGE_FIELDS.has(field)) {
          overlay[field] = spoke.value;
          continue;
        }
        const value = spoke.value ?? undefined;
        if (value === undefined) {
          if (snapshot[field] !== undefined) overlay[field] = marker('none-in-this-game');
        } else if (!isDeepStrictEqual(value, snapshot[field])) overlay[field] = value;
      }
      if (page) {
        const shipped = Object.fromEntries((['critRatio', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'hpCut'] as const).map(field => {
          const value = field in overlay ? overlay[field] : snapshot[field];
          return [field, isMissing(value) ? undefined : value];
        })) as ShippedEffects;
        const { values: styled, omitted } = styleValues(page, serebii?.effectRow(id), shipped);
        const styles = overlay.styles;
        if (styles && !isMissing(styles)) overlay.styles = { ...styles, ...styled };
        const lost = styles && !isMissing(styles) ? [] : Object.keys(styled).map(field => `${field} (no styles ship)`);
        for (const value of [...omitted, ...lost]) onArceusStyleOmitted?.(id, value);
      }
      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    out[id] = Object.keys(history).length === 0 ? move : { ...move, history } as Move;
  }
  return out;
}

/** The rules a Legends: Arceus style value holds to (ticket 183): it stands beside a value of its field, `turns` beside an effect, and `styles.hpCut` reads its payer from one entry. */
export function checkArceusStyleValues(moves: Readonly<Record<string, Move>>): Finding[] {
  return Object.entries(moves).flatMap(([id, move]) => {
    const overlay = (move.history as Record<string, Record<string, unknown>> | undefined)?.[SEREBII_GROUP];
    if (!overlay) return [];
    const snapshot = move as unknown as Record<string, unknown>;
    const at = (field: string): unknown => {
      const value = field in overlay ? overlay[field] : snapshot[field];
      return isMissing(value) ? undefined : value;
    };
    const styles = (at('styles') ?? {}) as Record<string, unknown>;
    const rows = [...(at('statChanges') as { chance?: number }[] | undefined ?? []), ...(at('ailments') as { chance?: number }[] | undefined ?? [])];
    const problems = (['drain', 'recoil', 'heal', 'hpCut', 'critRatio'] as const).filter(field => styles[field] && at(field) === undefined).map(field => `styles.${field} with no ${field}`);
    if (styles.chance && !rows.some(r => r.chance !== undefined)) problems.push('styles.chance with no chance');
    if (styles.turns && rows.length === 0) problems.push('styles.turns with no stat change or status');
    if (((at('hpCut') as unknown[] | undefined)?.length ?? 0) > 1) problems.push('more than one hpCut entry');
    return problems.map(problem => ({ severity: 'error' as const, check: 'arceus-effects:styles', message: `${id}: ${problem}` }));
  });
}
