import type { RawItemPrice } from '../pipeline/rawTypes';
import { DLC_BASE } from '../presence/build';
import type { Comparison } from './conflicts';
import type { Settled, SettledFields, Source } from './resolve';

export interface Price {
  buy?: number;
  sell?: number;
}

/**
 * A raw table of buy prices for the version groups it describes ([ADR 0005](../../docs/adr/0005-raw-game-data-sources.md)). It holds no sell price, and nothing here infers one.
 */
export interface BuySource {
  /** The name used in comparisons and conflict entries. */
  readonly name: Source;
  /** The version groups the table describes. */
  readonly groups: readonly string[];
  /**
   * A source below PokeAPI in trust ([ADR 0006](../../docs/adr/0006-source-trust-tiers.md)): it prices only what PokeAPI gives no buy price for, and a price PokeAPI has is
   * compared and never replaced.
   */
  readonly fillOnly?: boolean;
  /** The buy price of the item in the group, `null` where the table says it is not sold, `undefined` where the table has no row for it. */
  buy(itemId: string, group: string): number | null | undefined;
}

export interface PriceSources {
  items: Readonly<Record<string, { sourceIds: { pokeapi?: string } }>>;
  rows: readonly RawItemPrice[];
  sources: readonly BuySource[];
  /** Prices by group, then item id, for where neither PokeAPI nor a table has one. */
  fills: Readonly<Record<string, Readonly<Record<string, Price>>>>;
}

/** By item, then version group, under the field `price`. No entry means no source prices the item there. */
export type SettledPrices = Record<string, Record<string, SettledFields>>;

/**
 * One price per item and version group. PokeAPI's row, then a raw table's buy price over it (never over one PokeAPI has, for a fill-only table),
 * then the fill. Where PokeAPI and a table both price an item, their buy prices are compared.
 */
export function settlePrices({ items, rows, sources, fills }: PriceSources, groupIds: Iterable<string>): { values: SettledPrices; comparisons: Comparison[] } {
  const groups = [...groupIds];
  const byPlace = new Map(rows.filter(r => r.sell_price !== null).map(r => [`${r.item.name}:${r.versiongroup.name}`, r]));
  const values: SettledPrices = {};
  const comparisons: Comparison[] = [];
  for (const group of groups) {
    const source = sources.find(s => s.groups.includes(group));
    for (const [id, { sourceIds }] of Object.entries(items)) {
      const row = byPlace.get(`${sourceIds.pokeapi}:${group}`);
      const rowBuy = row?.purchase_price ?? undefined;
      const listed = source?.buy(id, group);
      if (row && source && listed !== undefined && !(source.fillOnly && rowBuy === undefined)) {
        comparisons.push({ kind: 'item', id, fieldPath: 'price.buy', versionGroup: group, a: { source: 'pokeapi', value: rowBuy }, b: { source: source.name, value: listed ?? undefined } });
      }
      const price = priceOf(row, source?.fillOnly && rowBuy !== undefined ? undefined : listed, source?.name, fills[group]?.[id]);
      if (price) (values[id] ??= {})[group] = { price };
    }
  }
  // A DLC adds to its base game's shops, so the base game's price covers it (ticket 021).
  for (const byGroup of Object.values(values)) {
    for (const [dlc, base] of Object.entries(DLC_BASE)) {
      if (groups.includes(dlc) && !byGroup[dlc] && byGroup[base]) byGroup[dlc] = byGroup[base];
    }
  }
  return { values, comparisons };
}

/** `table` is `undefined` where no table speaks for the buy price. */
function priceOf(row: RawItemPrice | undefined, table: number | null | undefined, tableName: Source | undefined, fill: Price | undefined): Settled | undefined {
  const buy = table === undefined ? row?.purchase_price ?? undefined : table ?? undefined;
  if (row) {
    // PokeAPI has a sell price for many items it has no buy price for.
    if (buy === undefined && table === undefined && fill?.buy !== undefined) return { value: { buy: fill.buy, sell: row.sell_price! }, source: 'bulbapedia' };
    const value: Price = { ...(buy !== undefined ? { buy } : {}), sell: row.sell_price! };
    return table != null ? { value, source: tableName! } : { value, source: 'pokeapi', own: true };
  }
  if (buy !== undefined) return { value: { buy }, source: tableName! };
  return fill && { value: fill, source: 'bulbapedia' };
}
