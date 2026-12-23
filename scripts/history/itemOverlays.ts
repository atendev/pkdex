import { isDeepStrictEqual } from 'node:util';
import { toId } from '../ids/toId.ts';
import type { RawItemPrice } from '../pipeline/rawTypes';
import type { TextRedactions } from '../pipeline/redactions';
import type { Item } from '../schema/item.ts';
import { loadBase, type Base } from './base.ts';
import { sourceFor, type BuySource } from './itemPrices.ts';
import type { MaterialPrice } from './bulbapediaPrices.ts';
import { hasOverlayPlace, type GateGroup, type Rosters } from './entityGate.ts';
import { marker } from './markers.ts';
import { PKMN_MODS } from './mods.ts';

interface PkmnItem {
  desc?: string;
  shortDesc?: string;
  fling?: { basePower: number; status?: string; volatileStatus?: string };
  naturalGift?: { basePower: number; type: string };
}

type Price = { buy?: number; sell?: number };
type Moves = Readonly<Record<string, { introducedIn: number }>>;

/** The version group whose prices the snapshot holds. */
const SNAPSHOT_GROUP = 'scarlet-violet';

const flingOf = (f: NonNullable<PkmnItem['fling']>): Exclude<Item['fling'], undefined> =>
  ({ power: f.basePower, ...(f.status ? { status: f.status } : {}), ...(f.volatileStatus ? { volatileStatus: f.volatileStatus } : {}) });

/** PokeAPI prices by item name, then version group. */
function pricesOf(rows: readonly RawItemPrice[]): Map<string, Map<string, Price>> {
  const out = new Map<string, Map<string, Price>>();
  for (const row of rows) {
    if (row.sell_price === null) continue;
    let byGroup = out.get(row.item.name);
    if (!byGroup) out.set(row.item.name, byGroup = new Map());
    byGroup.set(row.versiongroup.name, { ...(row.purchase_price !== null ? { buy: row.purchase_price } : {}), sell: row.sell_price });
  }
  return out;
}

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
 * with the Fling and Natural Gift moves deciding whether the two battle fields exist. `price` comes from the group's PokeAPI row,
 * or from `fills` (by group, then item id) where the group has neither a row nor a raw table's price.
 */
export function buildItemHistory(
  items: Readonly<Record<string, Item>>,
  groups: Readonly<Record<string, GateGroup>>,
  presence: Rosters,
  moves: Moves,
  priceRows: readonly RawItemPrice[],
  redactions: TextRedactions,
  buySources: readonly BuySource[] = [],
  fills: Readonly<Record<string, Readonly<Record<string, MaterialPrice>>>> = {},
): Record<string, Item> {
  const bases = new Map<number, Base>();
  const prices = pricesOf(priceRows);
  const out: Record<string, Item> = {};
  for (const [id, snapshot] of Object.entries(items)) {
    const byGroup = prices.get(snapshot.sourceIds.pokeapi ?? '');
    const price = byGroup?.get(SNAPSHOT_GROUP);
    const item: Item = price ? { ...snapshot, price } : snapshot;
    const showdown = item.sourceIds.showdown;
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
        if (value) { if (!isDeepStrictEqual(flingOf(value), item.fling)) overlay.fling = flingOf(value); }
        else if (item.fling !== undefined && (lacking || !unread)) overlay.fling = marker(lacking ? 'no-source' : 'none-in-this-game');
      }

      if (moveState('natural-gift', moves, group, generation, presence) === 'present') {
        const value = mod?.naturalGift ?? entry?.naturalGift;
        overlay.naturalGift = value ? { power: value.basePower, type: toId(value.type) } : marker(lacking ? 'no-source' : 'none-in-this-game');
      }

      // A raw table of the group's own wins on the buy price (ADR 0005) and never supplies a sell price.
      const row = byGroup?.get(group);
      const source = sourceFor(buySources, group);
      const listed = source?.buy(id, group);
      // A source below PokeAPI never replaces a buy price PokeAPI has.
      const table = source?.fillOnly && row?.buy !== undefined ? undefined : listed;
      const buy = table ?? undefined;
      const here: Price | undefined = table === undefined ? row : row ? { ...(buy !== undefined ? { buy } : {}), sell: row.sell } : buy !== undefined ? { buy } : undefined;
      const known: Price | undefined = here ?? fills[group]?.[id];
      if (known) { if (!isDeepStrictEqual(known, price)) overlay.price = known; }
      else if (price) overlay.price = marker('no-source');

      if (Object.keys(overlay).length > 0) history[group] = overlay;
    }
    out[id] = Object.keys(history).length === 0 ? item : { ...item, history };
  }
  return out;
}
