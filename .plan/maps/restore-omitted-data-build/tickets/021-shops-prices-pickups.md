---
type: task
blocked_by: [002-loading-and-limits, 007-missing-items, 017-one-time-pokemon, 018-wild-places, 019-encounter-holes, 020-raids-outbreaks]
assets: []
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

- [ ] `dex.shops` and `dex.items.pickups` answer, and the measured size is in the ticket.
- [ ] Tests above, type check and `bun run docs:check` pass
