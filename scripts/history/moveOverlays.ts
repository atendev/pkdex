import { isDeepStrictEqual } from 'node:util';
import { isMissing } from '../../src/missing.ts';
import type { Move } from '../schema/moves.ts';
import type { Finding } from '../pipeline/report.ts';
import { ARCEUS_MOVE_PAGES, styleValues, type ArceusMovePageRow, type ShippedEffects } from './arceusNumbers.ts';
import { ACTION_SPEED_PAGE, ARCEUS_MOVES_PAGE, readStyles, type ActionTimeRow, type ArceusMoveRow } from './arceusStyles.ts';
import type { BulbapediaData } from './bulbapediaSource.ts';
import { marker } from './markers.ts';
import type { SettledFields } from './resolve.ts';
import { SEREBII_GROUP, type Serebii } from './serebii.ts';
import { squash } from './serebiiSource.ts';
import { MOVE_HISTORY_FIELDS, type MoveHistoryField } from './settleMoves.ts';
import { ZA_MOVES_PAGE, zaVariants, type ZaMoveRow } from './zaMoves.ts';
import { ZA_GROUPS } from './zaMod.ts';
import type { ZaTextport } from './zaTextport.ts';

/**
 * The style values of a Legends: Arceus move (tickets 123 and 142), by move id: `readStyles` over Bulbapedia's rows, Serebii's mastery row and the shipped power and accuracy.
 * A move whose Serebii row cannot be trusted for this record (`serebii.arceus` is undefined) gets a conflict, and so does one Bulbapedia does not list.
 */
export function arceusStyles(
  serebii: Serebii | undefined, bulbapedia: BulbapediaData | undefined, id: string, shipped: { type?: unknown; category?: unknown },
): ReturnType<typeof readStyles> {
  const trusted = serebii?.arceus(id, shipped);
  if (!trusted) return { conflict: 'no Serebii row that fits the shipped type and category' };
  const rows = bulbapedia?.extracts[ARCEUS_MOVES_PAGE] as ArceusMoveRow[] | undefined;
  const key = squash(id);
  const times = bulbapedia?.extracts[ACTION_SPEED_PAGE] as ActionTimeRow[] | undefined;
  return readStyles(rows?.find(r => r.key === key), serebii?.styleRow(id), trusted, times?.find(r => r.key === key));
}

export interface MoveHistoryInput {
  moves: Readonly<Record<string, Move>>;
  /** In `version-groups.json` order. */
  groups: readonly string[];
  /** `resolveHistory(...).values.move`: by move, then group. No entry writes no overlay for the group. */
  resolved: Readonly<Record<string, Readonly<Record<string, SettledFields>>>> | undefined;
  /** True for a text a redaction removes, which then appears in no overlay. */
  redacted(id: string, field: MoveHistoryField): boolean;
  /** The Legends: Z-A datamine: the source of the timings, and with Bulbapedia of the variants. */
  zat?: ZaTextport;
  /** Serebii's Legends: Arceus pages: the source of the styles. */
  serebii?: Serebii;
  /** Bulbapedia's Legends: Arceus and Z-A move lists and pages: the styles and the variants. */
  bulbapedia?: BulbapediaData;
  /** Told each Agile, Strong or turns value a move page states that the build leaves out, with why (ticket 183). */
  onArceusStyleOmitted?(id: string, value: string): void;
  /** Told each timing, variant and styles value a source gives, so `granularity` can name the field. */
  onOwnValue?(field: MoveHistoryField, versionGroup: string): void;
}

/**
 * Writes each move's `history`: per version group with settled values, the fields that differ from the snapshot, in
 * record order. An optional field the snapshot has with no value there holds `none-in-this-game` (spec 10.1).
 */
export function buildMoveHistory({ moves, groups, resolved, redacted, zat, serebii, bulbapedia, onArceusStyleOmitted, onOwnValue }: MoveHistoryInput): Record<string, Move> {
  const movePages = new Map((bulbapedia?.extracts[ARCEUS_MOVE_PAGES] as ArceusMovePageRow[] | undefined ?? []).map(r => [r.key, r] as const));
  const zaRows = bulbapedia?.extracts[ZA_MOVES_PAGE] as ZaMoveRow[] | undefined;
  const zaVariantValues = zaVariants(zaRows, zat);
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
        if (field === 'cooldown' || field === 'duration' || field === 'windUpFrames' || field === 'executionFrames' || field === 'range') {
          // Only the Z-A groups have these: the dump's shot table, else a no-source marker.
          if ((ZA_GROUPS as readonly string[]).includes(group) && typeof move.num === 'number') {
            const timing = zat?.timing(move.num)?.[field];
            overlay[field] = timing ?? marker('no-source');
            if (timing !== undefined) onOwnValue?.(field, group);
          }
          continue;
        }
        if (field === 'plusMove' || field === 'rogueMega') {
          // Only the Z-A groups have variants: a move's value where the page and the dump agree on the power, a no-source marker where they do not, nothing where neither source has the variant.
          if (!(ZA_GROUPS as readonly string[]).includes(group) || typeof move.num !== 'number') continue;
          const kind = field === 'plusMove' ? 'plus' : 'rogue';
          const variant = zaVariantValues[kind].get(move.num);
          if (variant !== undefined) overlay[field] = variant ?? marker('no-source');
          if (variant) onOwnValue?.(field, group);
          continue;
        }
        if (field === 'styles') {
          // Only the Legends: Arceus group has styles: the move's values where the two pages agree with the shipped power and accuracy, a no-source marker where they do not, nothing where it has none.
          if (group === SEREBII_GROUP) {
            const read = arceusStyles(serebii, bulbapedia, id, { type: settled.type?.value ?? snapshot.type, category: settled.category?.value ?? snapshot.category });
            if (read.conflict !== undefined) overlay.styles = marker('no-source');
            else if (read.styles) {
              overlay.styles = read.styles;
              onOwnValue?.(field, group);
            }
          }
          continue;
        }
        const spoke = settled[field];
        if (!spoke) continue;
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
