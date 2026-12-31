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

## Size

Built from Bulbapedia pages saved on 2026-12-27 against a recent item and location index, as compact-indented JSON.

| Kind | Rows | Files | Raw | gzip, one stream |
| --- | --- | --- | --- | --- |
| `shops/` | 649 shops | 650 | 0.97 MB | 42 kB |
| `indexes/item-pickups/` | 16,557 rows | about 836 | 1.6 MB | 97 kB |

No file passes 54 kB. The whole package after tickets 018 to 021 is not measured: a full build fails on `catch-hauoli-city` before it writes (see the handoff).

## Handoff

Branch `t3/ship-shops-prices-items-ground`, the `wip:` commit that adds this section.

Done: extractor, build, pipeline step, price fills and DLC fill, `dex.shops`, `dex.items.pickups`, schema, tests, docs, `CHANGELOG`, `NOTICE`, `LICENSE-DATA`, limitations, ADR 0005. `bun test tests` (2166 pass), `typecheck` and `docs:check` passed.

Left, in order:
1. Run `deslop` on the diff against `cf2cac97`.
2. Run `council-audit` (no round run yet).
3. Fix findings, finish the report's audit section, replace this section with `## Answer`.

Notes for the auditor and the report:
- A live build stops at `catch-hauoli-city` (a section heading over 40 characters on the current page). That is older code this ticket does not touch; it belongs to ticket 034.
- The ticket's size is partial, as above.
- Saved pages: `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-ed5bbb35-c3f4283f7845461c/4cbaef06-903d-4984-a377-c7acb862e2df/scratchpad/bp/pages.json`.

Read first: `assets/021-shops-prices-pickups-report.md`, `scripts/build/places.ts`, `scripts/history/bulbapediaPlaces.ts`.
