import type { RawItemPrice } from '../pipeline/rawTypes';
import type { Comparison } from './conflicts';
import type { GateGroup } from './entityGate';

/**
 * A raw table of buy prices for the version groups it describes ([ADR 0005](../../docs/adr/0005-raw-game-data-sources.md)). It holds no sell price, and nothing here infers one.
 */
export interface BuySource {
  /** The name used in comparisons and conflict entries. */
  readonly name: string;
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

export const sourceFor = (sources: readonly BuySource[], group: string): BuySource | undefined => sources.find(s => s.groups.includes(group));

/**
 * Where PokeAPI and a raw table both price an item in one group, their buy prices are compared. A disagreement needs an entry in
 * `exceptions/history-conflicts.json`, and the table wins.
 */
export function compareBuyPrices(
  itemIds: Readonly<Record<string, { sourceIds: { pokeapi?: string } }>>,
  groups: Readonly<Record<string, GateGroup>>,
  rows: readonly RawItemPrice[],
  sources: readonly BuySource[],
): Comparison[] {
  const byName = new Map<string, string>(Object.entries(itemIds).flatMap(([id, item]) => (item.sourceIds.pokeapi ? [[item.sourceIds.pokeapi, id] as const] : [])));
  const out: Comparison[] = [];
  for (const row of rows) {
    const id = byName.get(row.item.name);
    const group = row.versiongroup.name;
    const source = sourceFor(sources, group);
    if (id === undefined || source === undefined || row.sell_price === null || !(group in groups)) continue;
    const table = source.buy(id, group);
    if (table === undefined || (source.fillOnly && row.purchase_price === null)) continue;
    out.push({ kind: 'item', id, fieldPath: 'price.buy', versionGroup: group, a: { source: 'pokeapi', value: row.purchase_price ?? undefined }, b: { source: source.name, value: table ?? undefined } });
  }
  return out.sort((x, y) => (`${x.versionGroup}:${x.id}` < `${y.versionGroup}:${y.id}` ? -1 : 1));
}
