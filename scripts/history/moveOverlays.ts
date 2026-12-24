import { isDeepStrictEqual } from 'node:util';
import type { Move as PkmnMove } from '@pkmn/dex';
import { moveEffectFields } from '../build/moves.ts';
import type { Move } from '../schema/moves.ts';
import { loadBase } from './base.ts';
import { marker } from './markers.ts';
import { isMissing } from '../../src/missing.ts';
import { PKMN_MODS } from './mods.ts';
import { ZA_GROUPS } from './zaMod.ts';
import type { ZaMove, ZaTextport } from './zaTextport.ts';
import { XD_GROUP, type XdCode, type XdMove } from './xdCode.ts';
import type { Pkhex } from './pkhex.ts';
import { ACTION_SPEED_PAGE, ARCEUS_MOVES_PAGE, readStyles, type ActionTimeRow, type ArceusMoveRow } from './arceusStyles.ts';
import { agreeReadings, effectValue, EFFECT_FIELDS, type ArceusReading, type EffectField } from './arceusEffects.ts';
import { ARCEUS_MOVE_PAGES, hpCutValue, numberedValue, styleValues, type ArceusMovePageRow, type ShippedEffects, type VetoStatus } from './arceusNumbers.ts';
import type { BulbapediaData } from './bulbapediaSource.ts';
import { ZA_MOVES_PAGE, zaVariants, type ZaMoveRow } from './zaMoves.ts';
import { squash } from './serebiiSource.ts';
import type { Finding } from '../pipeline/report.ts';
import type { Comparison } from './conflicts.ts';
import { CHAMPIONS_GROUP, championsPpOf, SEREBII_GROUP, type Serebii } from './serebii.ts';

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
  'type', 'category', 'power', 'accuracy', 'pp', 'priority', 'target', 'critRatio', 'cooldown', 'duration', 'windUpFrames', 'executionFrames', 'range', 'plusMove', 'rogueMega', 'styles', 'flags', 'effect', 'shortEffect',
  'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko', 'hpCut',
] as const;
export type MoveHistoryField = (typeof MOVE_HISTORY_FIELDS)[number];

/** Fields the resolver gives. The rest come from the group's `@pkmn` move entry. */
const RESOLVED: ReadonlySet<MoveHistoryField> = new Set(['type', 'category', 'power', 'accuracy', 'pp', 'priority', 'target']);

/** Side games known to differ from their generation, with no source for these fields (spec 2.1 rule 5). */
export const UNSOURCED_MOVE_GROUPS: ReadonlySet<string> = new Set(['legends-arceus', 'legends-za', 'mega-dimension']);
export const UNSOURCED_MOVE_FIELDS: ReadonlySet<MoveHistoryField> = new Set([
  'power', 'accuracy', 'pp', 'critRatio', 'effect', 'shortEffect', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko', 'hpCut',
]);
/** Growth's type differs in Z-A and no source gives it. */
const UNSOURCED_PLACES: ReadonlySet<string> = new Set(['growth:type:legends-za', 'growth:type:mega-dimension']);

/** The fields the datamine's move row supplies for a Z-A group. Of the rest of `UNSOURCED_MOVE_FIELDS`, `accuracy` and `pp` have two tables that disagree and the effect fields have no decoded source. */
const ZA_MOVE_FIELDS: readonly MoveHistoryField[] = ['type', 'power', 'critRatio', 'drain', 'recoil', 'heal'];
const zaValue = (move: ZaMove | undefined, field: MoveHistoryField): { has: boolean; value?: unknown } => {
  if (!move) return { has: false };
  if (field === 'type') return { has: true, value: move.type };
  if (field === 'power') return { has: true, value: move.power };
  if (field === 'critRatio') return { has: move.critRatio !== undefined, value: move.critRatio };
  if (field === 'drain' || field === 'recoil' || field === 'heal') return { has: true, value: move[field] };
  return { has: false };
};

/** The fields XD's table supplies for its group, read as the resolver reads the same fields. */
const XD_MOVE_FIELDS: readonly MoveHistoryField[] = ['type', 'power', 'accuracy', 'pp', 'priority'];
const xdValue = (move: XdMove | undefined, field: MoveHistoryField): { has: boolean; value?: unknown } =>
  move && XD_MOVE_FIELDS.includes(field) ? { has: true, value: move[field as 'type' | 'power' | 'accuracy' | 'pp' | 'priority'] } : { has: false };

/**
 * The fields the Legends: Arceus group gets: PP from PKHeX's table, power and accuracy from Serebii's attacks page (ADR 0005, 2026-12-10), and the crit ratio from the move's own page
 * through the percent-to-stage rule (ticket 114). A move with no `@pkmn` entry has no approved page of Serebii's, so its crit ratio is one above the stage its Bulbapedia page names (ticket 171).
 */
const ARCEUS_FIELDS: readonly MoveHistoryField[] = ['power', 'accuracy', 'pp', 'critRatio'];
const arceusValue = (
  { serebii, pkhex, unlisted }: { serebii?: Serebii; pkhex?: Pkhex; unlisted?: ArceusMovePageRow }, id: string, num: unknown, field: MoveHistoryField, shipped: { type?: unknown; category?: unknown },
): { has: boolean; value?: unknown } => {
  if (field === 'pp') {
    const pp = typeof num === 'number' ? pkhex?.arceusPp(num) : undefined;
    return pp === undefined ? { has: false } : { has: true, value: pp };
  }
  if (field === 'critRatio') {
    const named = unlisted?.critStage !== undefined && serebii?.arceus(id, shipped) ? unlisted.critStage[0] + 1 : undefined;
    const ratio = serebii?.arceusCrit(id, shipped) ?? named;
    return ratio === undefined ? { has: false } : { has: true, value: ratio };
  }
  const values = serebii?.arceus(id, shipped);
  return values === undefined ? { has: false } : { has: true, value: field === 'power' ? values.power : values.accuracy };
};

/**
 * The reading of a Legends: Arceus move's effect sentences (ticket 121). Serebii's pages and Bulbapedia's list each read it, and the move takes a reading only where both list it and agree (and only where Serebii's row has the shipped type and category, as for power and accuracy). `comparisons` holds one entry for each move whose two readings differ (`move:<id>:effects:legends-arceus`), which stays `no-source` and which `checkConflicts` fails on unless `exceptions/history-conflicts.json` records it (ticket 133).
 */
export function arceusReadings(serebii: Serebii | undefined, bulbapedia: BulbapediaData | undefined, ids: Iterable<string>): { byId: Map<string, ArceusReading>; comparisons: Comparison[] } {
  const bulba = new Map((bulbapedia?.extracts[ARCEUS_MOVES_PAGE] as ArceusReading[] | undefined ?? []).map(r => [r.key, r] as const));
  const sere = new Map((serebii?.data.arceus.effects ?? []).map(r => [r.key, r] as const));
  const byId = new Map<string, ArceusReading>();
  const comparisons: Comparison[] = [];
  const shown = ({ read, statuses, fields }: ArceusReading) => ({ read, statuses: [...statuses].sort(), fields });
  for (const id of ids) {
    const key = squash(id);
    const [a, b] = [sere.get(key), bulba.get(key)];
    const { reading, conflict } = agreeReadings(a, b);
    if (reading) byId.set(id, reading);
    if (conflict) comparisons.push({ kind: 'move', id, fieldPath: 'effects', versionGroup: SEREBII_GROUP, a: { source: 'serebii', value: shown(a!) }, b: { source: 'bulbapedia', value: shown(b!) } });
  }
  return { byId, comparisons };
}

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
const isEffectField = (field: string): field is EffectField => (EFFECT_FIELDS as readonly string[]).includes(field);

/**
 * The Champions mod's PP for a move: `championsPpOf` (the mod's own cap and PP formula) over the mod's `pp` where its move row has one and the Generation 9 value otherwise.
 * `undefined` where `@pkmn` has no entry for the move.
 */
export function championsModPp(showdown: string | undefined): number | undefined {
  const move = showdown === undefined ? undefined : loadBase(9).move(showdown);
  if (showdown === undefined || !move) return undefined;
  const held = PKMN_MODS[CHAMPIONS_GROUP]?.data.Moves?.[showdown] as { pp?: number; noPPBoosts?: boolean } | undefined;
  return championsPpOf(held?.pp ?? move.pp, held?.noPPBoosts ?? (move as { noPPBoosts?: boolean }).noPPBoosts ?? false);
}

/**
 * The Champions PP of a move (ticket 117): the PP the Serebii usable moves page gives it, and for a roster move the page does not list (Forest's Curse, King's Shield, Power Shift, Soft-Boiled,
 * Spore) the Champions mod's rule. The build checks that the page equals the rule on every move it lists, so the two sources never give different values.
 */
const championsPpValue = (serebii: Serebii | undefined, id: string, showdown: string | undefined): number | undefined =>
  serebii?.championsPp(id) ?? championsModPp(showdown);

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
  /** The Legends: Z-A datamine: its move row is the source of `ZA_MOVE_FIELDS` in the Z-A groups. */
  zat?: ZaTextport;
  /** The XD tables: the source of `XD_MOVE_FIELDS` in the XD group, over the other sources (ADR 0005). */
  xd?: XdCode;
  /** Serebii's Legends: Arceus attacks page: the source of `power` and `accuracy` in that group, below every other source (ticket 106), and its per-move pages the source of `critRatio` (ticket 114). */
  serebii?: Serebii;
  /** PKHeX's tables: the source of `pp` in the Legends: Arceus group. */
  pkhex?: Pkhex;
  /** Bulbapedia's Legends: Arceus move list: with Serebii's descriptions, the source of the effect fields in that group (ticket 121). */
  bulbapedia?: BulbapediaData;
  /** Told, for each Legends: Arceus effect value a move page states, how Serebii bears on it (ticket 169). */
  onArceusVeto?(id: string, field: MoveHistoryField, veto: VetoStatus): void;
  /** Told each Agile, Strong or turns value a move page states that the build leaves out, with why (ticket 183). */
  onArceusStyleOmitted?(id: string, value: string): void;
  /** Told each value XD's or the Legends: Arceus sources give a move in their own group, so `granularity` can name the field. */
  onOwnValue?(field: MoveHistoryField, versionGroup: string): void;
}

/** The fields of a Shadow record that XD's sources fill, apart from the ones every XD move takes from its table. */
const XD_SHADOW_FIELDS = ['pp', 'flags', 'critRatio', 'statChanges', 'ailments', 'hpCut'] as const;

/**
 * Writes each move's `history`: per version group where the move is present or unknown, the fields that differ from the
 * snapshot, in record order. A value no source supplies holds `no-source`, and an optional field the snapshot has with
 * no value there holds `none-in-this-game` (spec 10.1).
 */
export function buildMoveHistory({ moves, groups, rosters, resolved, effects, redacted, zat, xd, serebii, pkhex, bulbapedia, onArceusVeto, onArceusStyleOmitted, onOwnValue }: MoveHistoryInput): Record<string, Move> {
  const { byId: readings, comparisons } = arceusReadings(serebii, bulbapedia, Object.keys(moves));
  const movePages = new Map((bulbapedia?.extracts[ARCEUS_MOVE_PAGES] as ArceusMovePageRow[] | undefined ?? []).map(r => [r.key, r] as const));
  const mayMoves = new Set((bulbapedia?.extracts[ARCEUS_MOVES_PAGE] as ArceusReading[] | undefined ?? []).filter(r => r.may).map(r => r.key));
  // The gates of ticket 121 hold for the move pages too: Serebii's row fits the record and the two list pages do not disagree.
  const conflicting = new Set(comparisons.map(c => c.id));
  const arceusEffect = (id: string, category: unknown, type: unknown, field: MoveHistoryField) => {
    if (!isEffectField(field) || !serebii?.arceus(id, { type, category })) return { has: false, value: undefined };
    const reading = readings.get(id);
    const base = effectValue(reading, category, field);
    if (conflicting.has(id)) return base;
    const key = squash(id);
    const value = numberedValue(field, base, { category, reading, may: mayMoves.has(key), page: movePages.get(key), veto: serebii.effectRow(id) });
    if (value.veto) onArceusVeto?.(id, field, value.veto);
    return value;
  };
  const zaRows = bulbapedia?.extracts[ZA_MOVES_PAGE] as ZaMoveRow[] | undefined;
  const zaVariantValues = zaVariants(zaRows, zat);
  const listed = new Map(groups.map(g => {
    const roster = rosters[g]?.moves;
    return [g, roster && new Set([...(roster.present ?? []), ...(roster.unknown ?? [])])];
  }));
  const out: Record<string, Move> = {};
  for (const [id, move] of Object.entries(moves)) {
    const snapshot = move as unknown as Record<string, unknown>;
    if (move.type === 'shadow') {
      if (listed.get(XD_GROUP)?.has(id) !== false) {
        for (const field of XD_SHADOW_FIELDS) if (snapshot[field] !== undefined && !isMissing(snapshot[field])) onOwnValue?.(field, XD_GROUP);
      }
      out[id] = move;
      continue;
    }
    const history: Record<string, Record<string, unknown>> = {};
    for (const group of groups) {
      const ids = listed.get(group);
      if (ids && !ids.has(id)) continue;
      const values = resolved?.[id]?.[group];
      const held = effects(id, group);
      // A move `@pkmn` holds no entry of in the group still takes what the Legends: Arceus sources state: its numbers, styles and effects. A field no source states, its texts among them, holds `no-source`.
      const unlisted = !values && !held;
      const page = group === SEREBII_GROUP ? movePages.get(squash(id)) : undefined;
      if (unlisted && !page) continue;
      const overlay: Record<string, unknown> = {};
      const xdMove = group === XD_GROUP ? xd?.move(id) : undefined;
      for (const field of MOVE_HISTORY_FIELDS) {
        if (redacted(id, field)) continue;
        if (unlisted && field !== 'styles' && !UNSOURCED_MOVE_FIELDS.has(field)) continue;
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
        if (field === 'hpCut' && group === SEREBII_GROUP) {
          // Only the Legends: Arceus sources fill this group: `@pkmn`'s cost is the main games'.
          const cut = serebii?.arceus(id, { type: values?.type ?? snapshot.type, category: values?.category ?? snapshot.category }) ? hpCutValue(page, serebii.effectRow(id)) : undefined;
          if (cut?.veto) onArceusVeto?.(id, field, cut.veto);
          if (cut?.has) {
            onOwnValue?.(field, group);
            if (!isDeepStrictEqual(cut.value, snapshot.hpCut)) overlay.hpCut = cut.value;
          } else overlay.hpCut = marker('no-source');
          continue;
        }
        if (field === 'styles') {
          // Only the Legends: Arceus group has styles: the move's values where the two pages agree with the shipped power and accuracy, a no-source marker where they do not, nothing where it has none.
          if (group === SEREBII_GROUP) {
            const read = arceusStyles(serebii, bulbapedia, id, { type: values?.type ?? snapshot.type, category: values?.category ?? snapshot.category });
            if (read.conflict !== undefined) overlay.styles = marker('no-source');
            else if (read.styles) {
              overlay.styles = read.styles;
              onOwnValue?.(field, group);
            }
          }
          continue;
        }
        const za = (ZA_GROUPS as readonly string[]).includes(group) && ZA_MOVE_FIELDS.includes(field) && typeof move.num === 'number'
          ? zaValue(zat?.move(move.num), field) : { has: false };
        const arc = group === SEREBII_GROUP && ARCEUS_FIELDS.includes(field)
          ? arceusValue({ serebii, pkhex, unlisted: unlisted ? page : undefined }, id, move.num, field, { type: values?.type ?? snapshot.type, category: values?.category ?? snapshot.category }) : { has: false, value: undefined };
        const eff: { has: boolean; value?: unknown } = group === SEREBII_GROUP
          ? arceusEffect(id, values?.category ?? snapshot.category, values?.type ?? snapshot.type, field) : { has: false };
        const cha = group === CHAMPIONS_GROUP && field === 'pp' ? championsPpValue(serebii, id, move.sourceIds.showdown) : undefined;
        if (cha !== undefined) {
          if (cha !== snapshot.pp) overlay.pp = cha;
          continue;
        }
        const xdv = xdValue(xdMove, field);
        if (xdv.has || (arc.has && !isMissing(arc.value)) || (eff.has && !isMissing(eff.value))) onOwnValue?.(field, group);
        if (!za.has && !arc.has && !eff.has && unsourcedMoveValue(id, field, group)) { overlay[field] = marker('no-source'); continue; }
        const source = RESOLVED.has(field) ? values : held;
        if (!source && !za.has && !xdv.has && !arc.has && !eff.has) continue;
        const value = (xdv.has ? xdv.value : za.has ? za.value : arc.has ? arc.value : eff.has ? eff.value : source![field]) ?? undefined;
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
