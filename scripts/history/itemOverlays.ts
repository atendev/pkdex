import { isDeepStrictEqual } from 'node:util';
import { toId } from '../ids/toId.ts';
import type { TextRedactions } from '../pipeline/redactions';
import type { Item } from '../schema/item.ts';
import { loadBase, type Base } from './base.ts';
import type { Price, SettledPrices } from './settlePrices.ts';
import { hasOverlayPlace, type GateGroup, type Rosters } from './entityGate.ts';
import { marker } from './markers.ts';
import { isMissing } from '../../src/missing.ts';
import { PKMN_MODS } from './mods.ts';

interface PkmnItem {
  desc?: string;
  shortDesc?: string;
  fling?: { basePower: number; status?: string; volatileStatus?: string };
  naturalGift?: { basePower: number; type: string };
}

type Moves = Readonly<Record<string, { introducedIn: number }>>;

/** The version group whose prices the snapshot holds. */
const SNAPSHOT_GROUP = 'scarlet-violet';

const flingOf = (f: NonNullable<PkmnItem['fling']>): Exclude<Item['fling'], undefined> =>
  ({ power: f.basePower, ...(f.status ? { status: f.status } : {}), ...(f.volatileStatus ? { volatileStatus: f.volatileStatus } : {}) });

/** Whether the governing move exists in a group. `unsourced` is a group with no move roster, or one that lists the move as unknown, where the field is left alone. */
function moveState(id: string, moves: Moves, group: string, generation: number, presence: Rosters): 'present' | 'absent' | 'unsourced' {
  const introducedIn = moves[id]?.introducedIn;
  if (introducedIn === undefined || introducedIn > generation) return 'absent';
  const roster = presence[group]?.moves;
  if (roster === undefined || roster.unknown?.includes(id)) return 'unsourced';
  return roster.present.includes(id) ? 'present' : 'absent';
}

/**
 * Writes each item's snapshot `price` and its `history`. Text, `fling` and `naturalGift` come from the group's `@pkmn` entry,
 * with the Fling and Natural Gift moves deciding whether the two battle fields exist. `price` is the group's settled one.
 */
export function buildItemHistory(
  items: Readonly<Record<string, Item>>,
  groups: Readonly<Record<string, GateGroup>>,
  presence: Rosters,
  moves: Moves,
  prices: SettledPrices,
  redactions: TextRedactions,
): Record<string, Item> {
  const bases = new Map<number, Base>();
  const out: Record<string, Item> = {};
  for (const [id, snapshot] of Object.entries(items)) {
    const price = prices[id]?.[SNAPSHOT_GROUP]?.price?.value as Price | undefined;
    const item: Item = price ? { ...snapshot, price } : snapshot;
    const showdown = item.sourceIds.showdown;
    // A snapshot power `@pkmn` does not give was filled from PokeAPI, and holds in every group with the move.
    let nine = bases.get(9);
    if (!nine) bases.set(9, nine = loadBase(9));
    const filled = item.fling !== undefined && !isMissing(item.fling)
      && item.fling.power !== (showdown === undefined ? undefined : (nine.item(showdown) as PkmnItem | undefined)?.fling?.basePower);
    const history: NonNullable<Item['history']> = {};
    for (const [group, { generation }] of Object.entries(groups)) {
      if (!hasOverlayPlace(item, generation, presence[group]?.items)) continue;
      let base = bases.get(generation);
      if (!base) bases.set(generation, base = loadBase(generation));
      const entry = showdown === undefined ? undefined : base.item(showdown) as PkmnItem | undefined;
      const mod = showdown === undefined ? undefined : PKMN_MODS[group]?.data.Items?.[showdown] as PkmnItem | undefined;
      // `@pkmn` knows the item and has no entry for this generation. Generation 9 entries it only holds as `Future` keep the snapshot.
      const unread = showdown !== undefined && entry === undefined;
      const lacking = unread && generation < 9;
      const overlay: Record<string, unknown> = {};

      for (const [field, upstream] of [['effect', mod?.desc ?? entry?.desc], ['shortEffect', mod?.shortDesc ?? entry?.shortDesc]] as const) {
        if (item[field] === undefined) continue;
        if (lacking) { overlay[field] = marker('no-source'); continue; }
        const value = redactions.text('item', id, field, upstream);
        if (value !== undefined && value !== item[field]) overlay[field] = value;
      }

      const fling = moveState('fling', moves, group, generation, presence);
      if (fling === 'absent') overlay.fling = marker('did-not-exist');
      else if (fling === 'present') {
        const value = mod?.fling ?? entry?.fling;
        if (value && !(filled && value.basePower === 0)) { if (!isDeepStrictEqual(flingOf(value), item.fling)) overlay.fling = flingOf(value); }
        else if (!filled && item.fling !== undefined && (lacking || !unread)) overlay.fling = marker(lacking ? 'no-source' : 'none-in-this-game');
      }

      if (moveState('natural-gift', moves, group, generation, presence) === 'present') {
        const value = mod?.naturalGift ?? entry?.naturalGift;
        overlay.naturalGift = value ? { power: value.basePower, type: toId(value.type) } : marker(lacking ? 'no-source' : 'none-in-this-game');
      }

      const known = prices[id]?.[group]?.price?.value;
      if (known) { if (!isDeepStrictEqual(known, price)) overlay.price = known; }
      else if (price) overlay.price = marker('no-source');

      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    out[id] = Object.keys(history).length === 0 ? item : { ...item, history };
  }
  return out;
}
