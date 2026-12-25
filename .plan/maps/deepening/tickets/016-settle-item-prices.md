---
type: task
blocked_by: [12, 13]
---

# Settle each item price in one place

## Question

An item's price has four sources, and the order between them is spread over the item writer (`itemOverlays.ts`), a comparison (`itemPrices.ts`) and the granularity step (`versionGroupGranularity.ts`), which never looks at Bulbapedia's prices. Settle each price to a value and its source in the resolver, so the writer only compares with the snapshot and granularity follows the source.

Found by the 2026-12-24 architecture survey.

Done when:

- One module holds the price order, and the item writer chooses no source.
- `item.price` granularity comes from the settled values, like other history fields.
- An `--offline` build gives the same `data/`, byte for byte, before and after.
- Typecheck, `bun test tests` and `docs:check` pass.

## Answer

`settlePrices` (`scripts/history/settlePrices.ts`) holds the price order: PokeAPI's row, then a raw table's buy price over it (never over one PokeAPI has, for a fill-only table), then the Bulbapedia fill. `resolveHistory` calls it, so prices reach the conflict check and `item.price` granularity the same way other fields do. `buildItemHistory` only compares with the snapshot. `itemPrices.ts` and the `itemPriceFindings` output are gone. A price built from a table's `buy` and PokeAPI's `sell` names the table as its source.

One rule changed without changing data: a group a table describes, where no item gets a price, no longer lists `item.price`. Built data is byte-identical.
