import type { Move as PkmnMove } from '@pkmn/dex';
import { isMissing } from '../../src/missing.ts';
import { moveEffectFields } from '../build/moves.ts';
import type { RawMove } from '../build/moveValues.ts';
import { SHADOW_MISSING_FIELDS } from '../build/shadow.ts';
import type { Move } from '../schema/moves.ts';
import { agreeReadings, effectValue, EFFECT_FIELDS, type ArceusReading, type EffectField } from './arceusEffects.ts';
import { hpCutValue, numberedValue, type ArceusMovePageRow, type VetoStatus } from './arceusNumbers.ts';
import { arceusStyles } from './arceusStyles.ts';
import { loadBase } from './base.ts';
import type { Bulbapedia } from './bulbapedia.ts';
import type { Comparison } from './conflicts.ts';
import type { Rosters } from './entityGate.ts';
import { marker } from './markers.ts';
import type { Mechanics } from '../schema/world.ts';
import { PKMN_MODS } from './mods.ts';
import { PKHEX_NAME, type Pkhex } from './pkhex.ts';
import { ARCEUS_PAGES, UNSOURCED, type Settled, type SettledFields, type Source } from './resolve.ts';
import { CHAMPIONS_GROUP, championsPpOf, SEREBII_GROUP, SEREBII_NAME, type Serebii } from './serebii.ts';
import { squash } from './serebiiSource.ts';
import { XD_GROUP, XDCODE_NAME, type XdCode, type XdMove } from './xdCode.ts';
import { ZA_UNCODED, type ZaEffectRow } from './zaEffects.ts';
import { zaVariants } from './zaMoves.ts';
import { PAGE_FACTS } from './pageFacts.ts';
import { ZA_DURATIONS, ZA_PAGE_FACTS, ZA_PLUS_EFFECTS } from './zaPageFacts.ts';
import { ZA_GROUPS } from './zaMod.ts';
import { ZA_TEXTPORT_NAME, type ZaMove, type ZaTextport, type ZaTiming } from './zaTextport.ts';

/** Mod keys that Showdown blanks because its code applies the effect instead, so the generation's value stands. */
const MOVED_TO_CODE: Readonly<Record<string, readonly string[]>> = { 'champions:curse': ['volatileStatus'] };

/** The effect fields of a move in one group: the generation's `@pkmn` entry with the group's mod laid over it. */
export function pkmnMoveEffects(record: Pick<Move, 'introducedIn' | 'sourceIds'>, generation: number, versionGroup: string) {
  const showdown = record.sourceIds.showdown;
  const base = loadBase(generation);
  const move = showdown && record.introducedIn <= generation ? base.move(showdown) : undefined;
  if (!move) return undefined;
  const raw = base.rawMove(showdown!);
  const held = PKMN_MODS[versionGroup]?.data.Moves?.[showdown!];
  if (!held) return moveEffectFields(move, { raw, generation });
  const blanked = MOVED_TO_CODE[`${versionGroup}:${showdown}`] ?? [];
  const entry = Object.fromEntries(Object.entries(held).filter(([key]) => !blanked.includes(key))) as RawMove & { secondary?: unknown; secondaries?: unknown; condition?: object };
  const secondaries = 'secondaries' in entry ? entry.secondaries
    : 'secondary' in entry ? (entry.secondary ? [entry.secondary] : null)
    : (move as { secondaries?: unknown }).secondaries;
  const condition = { ...(move as { condition?: object }).condition, ...entry.condition };
  return moveEffectFields({ ...move, ...entry, secondaries, condition } as unknown as PkmnMove, { raw: { ...raw, ...entry }, generation });
}

/** The fields only Showdown states, in record order. */
export const SIMULATOR_HISTORY_FIELDS = [
  'alwaysCrits', 'breaksProtect', 'stalling', 'callsMove', 'thawsTarget', 'switchesTarget', 'switchesUser', 'crashDamage', 'ignoresDefenseStages', 'ignoresEvasionStages', 'ignoresAbility', 'typeImmunity',
  'accuracyPerHit', 'noPpBoosts', 'ignoresRedirection', 'usableAsleep', 'boostedBySheerForce', 'stealsBoosts', 'smartTarget', 'defensiveStat', 'offensiveStat', 'offensiveStatOwner', 'fixedDamage', 'weather', 'fieldEffect', 'effectTurns',
] as const;
const SIMULATOR_FIELDS: ReadonlySet<string> = new Set(SIMULATOR_HISTORY_FIELDS);

/** Move history fields, in record order. */
export const MOVE_HISTORY_FIELDS = [
  'type', 'category', 'power', 'accuracy', 'pp', 'priority', 'target', 'critRatio', 'cooldown', 'duration', 'windUpFrames', 'executionFrames', 'range', 'plusMove', 'rogueMega', 'styles', 'flags', 'effect', 'shortEffect',
  'statChanges', 'swapsStats', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko', 'hpCut',
  ...SIMULATOR_HISTORY_FIELDS,
] as const;
export type MoveHistoryField = (typeof MOVE_HISTORY_FIELDS)[number];

/** Fields only the Z-A dump and the style pages give. No snapshot or `@pkmn` entry holds them, so an overlay writes them as settled. */
export const DUMP_AND_PAGE_FIELDS: ReadonlySet<MoveHistoryField> = new Set(['cooldown', 'duration', 'windUpFrames', 'executionFrames', 'range', 'plusMove', 'rogueMega', 'styles']);

const isHistoryField = (field: string): field is MoveHistoryField => (MOVE_HISTORY_FIELDS as readonly string[]).includes(field);

/** Fields the resolver's layers give. The rest come from the group's `@pkmn` move entry. */
const LAYERED: ReadonlySet<MoveHistoryField> = new Set(['type', 'category', 'power', 'accuracy', 'pp', 'priority', 'target']);

/** Side games known to differ from their generation, with no source for these fields (spec 2.1 rule 5). */
export const UNSOURCED_MOVE_GROUPS: ReadonlySet<string> = new Set(['legends-arceus', 'legends-za', 'mega-dimension']);
export const UNSOURCED_MOVE_FIELDS: ReadonlySet<MoveHistoryField> = new Set([
  'power', 'accuracy', 'pp', 'critRatio', 'effect', 'shortEffect', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko', 'hpCut',
]);
/** Growth's type differs in Z-A and no source gives it. */
const UNSOURCED_PLACES: ReadonlySet<string> = new Set(['growth:type:legends-za', 'growth:type:mega-dimension']);

/** The fields the datamine's move row supplies for a Z-A group beyond its type and power, which the resolver's layers give. Of the rest of `UNSOURCED_MOVE_FIELDS`, `accuracy` and `pp` have two tables that disagree and the effect fields have no decoded source. */
const zaValue = (move: ZaMove | undefined, field: MoveHistoryField): { has: boolean; value?: unknown } => {
  if (!move) return { has: false };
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
  { serebii, pkhex, unlisted }: { serebii?: Serebii; pkhex?: Pick<Pkhex, 'arceusPp'>; unlisted?: ArceusMovePageRow }, id: string, num: unknown, field: MoveHistoryField, shipped: { type?: unknown; category?: unknown },
): { has: false } | { has: true; value: unknown; source: Source } => {
  if (field === 'pp') {
    const pp = typeof num === 'number' ? pkhex?.arceusPp(num) : undefined;
    return pp === undefined ? { has: false } : { has: true, value: pp, source: PKHEX_NAME };
  }
  if (field === 'critRatio') {
    const named = unlisted?.critStage !== undefined && serebii?.arceus(id, shipped) ? unlisted.critStage[0] + 1 : undefined;
    const crit = serebii?.arceusCrit(id, shipped);
    const ratio = crit ?? named;
    return ratio === undefined ? { has: false } : { has: true, value: ratio, source: crit === undefined ? ARCEUS_PAGES : SEREBII_NAME };
  }
  const values = serebii?.arceus(id, shipped);
  return values === undefined ? { has: false } : { has: true, value: field === 'power' ? values.power : values.accuracy, source: SEREBII_NAME };
};

/**
 * The reading of a Legends: Arceus move's effect sentences (ticket 121). Serebii's pages and Bulbapedia's list each read it, and the move takes a reading only where both list it and agree (and only where Serebii's row has the shipped type and category, as for power and accuracy). `comparisons` holds one entry for each move whose two readings differ (`move:<id>:effects:legends-arceus`), which stays `no-source` and which `checkConflicts` fails on unless `exceptions/history-conflicts.json` records it (ticket 133).
 */
export function arceusReadings(serebii: Serebii | undefined, bulbapedia: Bulbapedia | undefined, ids: Iterable<string>): { byId: Map<string, ArceusReading>; comparisons: Comparison[] } {
  const sere = new Map((serebii?.data.arceus.effects ?? []).map(r => [r.key, r] as const));
  const byId = new Map<string, ArceusReading>();
  const comparisons: Comparison[] = [];
  const shown = ({ read, statuses, fields }: ArceusReading) => ({ read, statuses: [...statuses].sort(), fields });
  for (const id of ids) {
    const key = squash(id);
    const [a, b] = [sere.get(key), bulbapedia?.arceusMove(id)];
    const { reading, conflict } = agreeReadings(a, b);
    if (reading) byId.set(id, reading);
    if (conflict) comparisons.push({ kind: 'move', id, fieldPath: 'effects', versionGroup: SEREBII_GROUP, a: { source: 'serebii', value: shown(a!) }, b: { source: 'bulbapedia', value: shown(b!) } });
  }
  return { byId, comparisons };
}

type Shipped = { type?: unknown; category?: unknown };
const NO_SOURCE_VALUE: Settled = { value: marker('no-source'), source: UNSOURCED };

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
const championsPpValue = (serebii: Serebii | undefined, id: string, showdown: string | undefined): { value: number; source: Source } | undefined => {
  const listed = serebii?.championsPp(id);
  if (listed !== undefined) return { value: listed, source: SEREBII_NAME };
  const value = championsModPp(showdown);
  return value === undefined ? undefined : { value, source: 'champions' };
};

export const unsourcedMoveValue = (id: string, field: MoveHistoryField, versionGroup: string): boolean =>
  (UNSOURCED_MOVE_GROUPS.has(versionGroup) && UNSOURCED_MOVE_FIELDS.has(field)) || UNSOURCED_PLACES.has(`${id}:${field}:${versionGroup}`);

/**
 * A Z-A move's `ailments` or `statChanges` from its page's description. An effect named with no chance holds a marker in place of the chance. A damaging move whose description names none
 * has none; a status move's description is its whole effect, so one it names nothing for stays `no-source`.
 */
function zaEffect(row: ZaEffectRow | undefined, id: string, category: unknown, field: MoveHistoryField): Settled | undefined {
  if (!row || (field !== 'ailments' && field !== 'statChanges') || ZA_UNCODED[row.key] === field) return undefined;
  const effects: readonly { chance?: number | 'unknown' }[] = field === 'ailments' ? row.ailments : row.stats;
  if (effects.length === 0) return category === 'status' ? undefined : { value: undefined, source: 'bulbapedia' };
  return { value: effects.map(e => (e.chance === 'unknown' ? { ...e, chance: marker('no-source') } : e)), source: 'bulbapedia' };
}

/** A move's settled values, by move and then version group. */
export type MoveSettled = Record<string, Record<string, SettledFields>>;

/** The snapshot fields the settling reads. */
export type SettledMove = Pick<Move, 'introducedIn' | 'sourceIds'> & { num?: unknown; type?: unknown; category?: unknown };

export interface SettleMovesInput {
  mechanics?: Readonly<Record<string, Mechanics>>;
  moves: Readonly<Record<string, SettledMove>>;
  groups: readonly { id: string; generation: number }[];
  /** `presence/{vg}.json`. A group with no `moves` key reads every move as unknown. */
  rosters?: Rosters;
  /** `@pkmn`'s effect fields for a move in a group, or undefined when it holds no entry. */
  effects(id: string, versionGroup: string, generation: number): Readonly<Record<string, unknown>> | undefined;
  zat?: Pick<ZaTextport, 'move' | 'moveNumbers' | 'timing'>;
  xd?: Pick<XdCode, 'move'>;
  serebii?: Serebii;
  pkhex?: Pick<Pkhex, 'arceusPp'>;
  /** Bulbapedia's Legends: Arceus and Z-A move lists and pages. */
  bulbapedia?: Bulbapedia;
}

/** For each veto status, the `id:field` places where Serebii bears so on an effect value a move page states (ticket 169). */
export type ArceusVetoes = Record<VetoStatus, string[]>;

/** The move ids a group's roster lists, or undefined when the group has no `moves` roster. */
const listedMoves = (rosters: Rosters | undefined, group: string): ReadonlySet<string> | undefined => {
  const roster = rosters?.[group]?.moves;
  return roster && new Set([...(roster.present ?? []), ...(roster.unknown ?? [])]);
};

/**
 * Lays each move's sources over the layered values in `values`, so every history field a source or a marker speaks for holds one value and its source.
 * A group whose roster does not list the move keeps no entry. A Shadow record keeps its snapshot values, which XD's sources give.
 */
export function settleMoves(
  { moves, groups, rosters, effects, zat, xd, serebii, pkhex, bulbapedia, mechanics }: SettleMovesInput, values: MoveSettled,
): { comparisons: Comparison[]; vetoes: ArceusVetoes } {
  const { byId: readings, comparisons } = arceusReadings(serebii, bulbapedia, Object.keys(moves));
  const vetoes: ArceusVetoes = { agreed: [], alone: [], vetoed: [] };
  // The gates of ticket 121 hold for the move pages too: Serebii's row fits the record and the two list pages do not disagree.
  const conflicting = new Set(comparisons.map(c => c.id));
  const arceusEffect = (id: string, shipped: Shipped, field: MoveHistoryField) => {
    if (!isEffectField(field) || !serebii?.arceus(id, shipped)) return { has: false, value: undefined };
    const reading = readings.get(id);
    const base = effectValue(reading, shipped.category, field);
    if (conflicting.has(id)) return base;
    const page = bulbapedia?.arceusMovePage(id);
    let value = numberedValue(field, base, { category: shipped.category, reading, may: bulbapedia?.arceusMove(id)?.may ?? false, page, veto: serebii.effectRow(id) });
    // A damaging move whose statuses are unknown takes no state either: the list would read as complete.
    if (field === 'ailments' && page?.volatiles.length && !value.veto && (value.has || shipped.category === 'status')) {
      value = { ...value, has: true, value: [...(value.value as unknown[] | undefined ?? []), ...page.volatiles] };
    }
    if (value.veto) vetoes[value.veto].push(`${id}:${field}`);
    return value;
  };
  const listed = new Map(groups.map(g => [g.id, listedMoves(rosters, g.id)] as const));
  const variants = zaVariants(bulbapedia?.zaMoves(), zat);
  const zaHits = new Map((bulbapedia?.zaMoves() ?? []).flatMap(r => r.variant === 'base' && r.hits !== undefined ? [[r.num, r.hits] as const] : []));

  /** A value the Z-A dump or the Legends: Arceus style pages give a move in a group, or a `no-source` marker, or nothing where they have no such thing. */
  const dumpOrPageValue = (id: string, num: unknown, field: MoveHistoryField, group: string, shipped: Shipped): Settled | undefined => {
    if (field === 'styles') {
      if (group !== SEREBII_GROUP) return undefined;
      const read = arceusStyles(serebii, bulbapedia, id, shipped);
      if (read.conflict !== undefined) return NO_SOURCE_VALUE;
      return read.styles && { value: read.styles, source: SEREBII_NAME };
    }
    if (!(ZA_GROUPS as readonly string[]).includes(group) || typeof num !== 'number') return undefined;
    if (field === 'plusMove' || field === 'rogueMega') {
      // A move's variant where the page and the dump agree on the power, a marker where they do not.
      const variant = variants[field === 'plusMove' ? 'plus' : 'rogue'].get(num);
      if (variant === undefined) return undefined;
      if (!variant) return NO_SOURCE_VALUE;
      return { value: field === 'plusMove' ? { ...variant, ...ZA_PLUS_EFFECTS[id] } : variant, source: ZA_TEXTPORT_NAME };
    }
    const timing = zat?.timing(num)?.[field as keyof ZaTiming];
    const box = field === 'duration' ? ZA_DURATIONS[id] : undefined;
    if (box && timing !== undefined) {
      comparisons.push({ kind: 'move', id, fieldPath: field, versionGroup: group, a: { source: 'bulbapedia', value: box.page }, b: { source: ZA_TEXTPORT_NAME, value: timing } });
      if (box.wins === 'page') return { value: box.page, source: 'bulbapedia' };
    }
    return timing === undefined ? NO_SOURCE_VALUE : { value: timing, source: ZA_TEXTPORT_NAME };
  };

  for (const [id, move] of Object.entries(moves)) {
    const snapshot = move as unknown as Record<string, unknown>;
    // A Shadow record is XD's own: the fields PokeAPI lacks hold a value only where XD's sources give one.
    if (move.type === 'shadow') {
      if (listed.get(XD_GROUP)?.has(id) === false) continue;
      const held = SHADOW_MISSING_FIELDS.filter(field => isHistoryField(field) && snapshot[field] !== undefined)
        .map(field => [field, { value: snapshot[field], source: XDCODE_NAME }] as const);
      (values[id] ??= {})[XD_GROUP] = { ...values[id]?.[XD_GROUP], ...Object.fromEntries(held) };
      continue;
    }
    for (const { id: group, generation } of groups) {
      if (listed.get(group)?.has(id) === false) {
        delete values[id]?.[group];
        continue;
      }
      const layered = values[id]?.[group];
      const held = effects(id, group, generation);
      // A move `@pkmn` holds no entry of in the group still takes what the Legends: Arceus sources state. A field no source states, its texts among them, holds `no-source`.
      const unlisted = !layered && !held;
      const page = group === SEREBII_GROUP ? bulbapedia?.arceusMovePage(id) : undefined;
      if (unlisted && !page) continue;
      const fields: Record<string, Settled> = {};
      // The Arceus readers take the settled type and category, which no layer above these changes in their group.
      const shipped: Shipped = { type: layered?.type?.value ?? snapshot.type, category: layered?.category?.value ?? snapshot.category };
      const inZa = (ZA_GROUPS as readonly string[]).includes(group);
      const category = PAGE_FACTS[group]?.[id]?.category;
      if (category !== undefined) shipped.category = category;
      const zaMove = inZa && typeof move.num === 'number' ? zat?.move(move.num) : undefined;
      const facts: Readonly<Record<string, unknown>> = inZa
        ? { ...ZA_PAGE_FACTS[id], ...(typeof move.num === 'number' && zaHits.has(move.num) ? { multihit: zaHits.get(move.num) } : {}) }
        : PAGE_FACTS[group]?.[id] ?? {};
      const zaPage = inZa ? bulbapedia?.zaMovePage(id) : undefined;
      const xdMove = group === XD_GROUP ? xd?.move(id) : undefined;
      for (const field of MOVE_HISTORY_FIELDS) {
        if ((field === 'accuracy' || field === 'pp') && mechanics?.[group]?.[field] === 'absent') {
          fields[field] = { value: marker('did-not-exist'), source: 'mechanics' };
          continue;
        }
        if (DUMP_AND_PAGE_FIELDS.has(field)) {
          const spoke = dumpOrPageValue(id, move.num, field, group, shipped);
          if (spoke) fields[field] = spoke;
          continue;
        }
        if (unlisted && !UNSOURCED_MOVE_FIELDS.has(field) && !(field in facts)) continue;
        if (field === 'hpCut' && group === SEREBII_GROUP) {
          // Only the Legends: Arceus sources fill this group: `@pkmn`'s cost is the main games'.
          const cut = serebii?.arceus(id, shipped) ? hpCutValue(page, serebii.effectRow(id)) : undefined;
          if (cut?.veto) vetoes[cut.veto].push(`${id}:${field}`);
          fields[field] = cut?.has ? { value: cut.value, source: ARCEUS_PAGES } : NO_SOURCE_VALUE;
          continue;
        }
        const championsPp = group === CHAMPIONS_GROUP && field === 'pp' ? championsPpValue(serebii, id, move.sourceIds.showdown) : undefined;
        if (championsPp !== undefined) {
          fields[field] = championsPp;
          continue;
        }
        const xdv = xdValue(xdMove, field);
        const za = zaValue(zaMove, field);
        const arc = group === SEREBII_GROUP && ARCEUS_FIELDS.includes(field) ? arceusValue({ serebii, pkhex, unlisted: unlisted ? page : undefined }, id, move.num, field, shipped) : undefined;
        const eff: { has: boolean; value?: unknown } = group === SEREBII_GROUP ? arceusEffect(id, shipped, field) : { has: false };
        const zaRead = zaEffect(zaPage, id, shipped.category, field);
        if (field in facts) fields[field] = { value: facts[field], source: 'bulbapedia' };
        else if (zaRead) fields[field] = zaRead;
        else if (xdv.has) fields[field] = { value: xdv.value, source: XDCODE_NAME };
        else if (za.has) fields[field] = { value: za.value, source: ZA_TEXTPORT_NAME };
        else if (arc?.has) fields[field] = { value: arc.value, source: arc.source };
        else if (eff.has) fields[field] = { value: eff.value, source: ARCEUS_PAGES };
        // The datamine's type and power are already in the layers, above the unsourced marker.
        else if (zaMove && layered && (field === 'type' || field === 'power')) fields[field] = layered[field]!;
        else if (unsourcedMoveValue(id, field, group)) fields[field] = NO_SOURCE_VALUE;
        // Marked only where the move has a value: a marker on every move would say nothing.
        else if (UNSOURCED_MOVE_GROUPS.has(group) && SIMULATOR_FIELDS.has(field)) {
          if (snapshot[field] !== undefined || held?.[field] !== undefined) fields[field] = NO_SOURCE_VALUE;
        }
        else if (LAYERED.has(field)) {
          if (layered) fields[field] = layered[field]!;
        } else if (held) fields[field] = { value: held[field], source: '@pkmn' };
      }
      (values[id] ??= {})[group] = fields;
    }
  }
  return { comparisons, vetoes };
}
