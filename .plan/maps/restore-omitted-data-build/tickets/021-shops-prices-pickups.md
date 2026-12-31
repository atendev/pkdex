---
type: task
blocked_by: [002-loading-and-limits, 007-missing-items, 017-one-time-pokemon, 018-wild-places, 019-encounter-holes, 020-raids-outbreaks]
assets: [021-shops-prices-pickups-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T04:42:38Z
---

# Ship shops, prices and items on the ground

## Question

`Shop`, `ItemPickup`, the new prices, DLC prices, Victory Point and Colorful Screw rows. Measure package size after tickets 018 to 021 and record it.

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md). Read their Answers. Do not reopen them.

## Tests

- No page note ships as a `condition`.
- A price is never worked out from another.
- Equal pickup rows merge into `count`.
- za-textport checks the Colorful Screw prices.

## Done when

- [x] `dex.shops` and `dex.items.pickups` answer, and the measured size is in the ticket.
- [x] Tests above, type check and `bun run docs:check` pass

## Size

Measured on 2026-12-31 from a build of the data after tickets 018 to 021.

| What | Files | Raw | gzip, one stream |
| --- | --- | --- | --- |
| All of `data/` | 18,309 | 107.6 MB | 9.14 MB |
| `shops/` | 651 | 0.72 MB | 55 kB |
| `indexes/item-pickups/` | 836 | 1.18 MB | 97 kB |

`npm pack --dry-run` gives 11.3 MB packed and 108.2 MB unpacked, 18,381 files. `manifest.json` (2.4 MB) is the one data file over 1 MB, and the size checks raised no error.

The build needed three workarounds in a scratch copy, none committed, for failures in older steps: the prose check on two live Bulbapedia pages (`catch-hauoli-city`, `trainers-3`), 10 trainer battles that `tables/trainer-ids.json` does not number, and six golden records.

## Answer

`Shop` and `ItemPickup` ship through `dex.shops` and `dex.items.pickups`, with 650 shops and 16,533 pickup rows, 159 Victory Point and 15 Colorful Screw lines. Shop prices fill `Item.price` where no other source has a buy price, a DLC takes its base game's price where its own shops give none, and pret's number wins where a shop table differs. `manifests/` still need a fresh-source build.

Choices, audit and what was not checked: [report](../assets/021-shops-prices-pickups-report.md).
