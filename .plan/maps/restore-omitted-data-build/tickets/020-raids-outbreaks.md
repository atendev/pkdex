---
type: task
blocked_by: [017-one-time-pokemon]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship raids and event outbreaks

## Question

`Raid` and `EventOutbreak` with their forme indexes and lookups.

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md). Read their Answers. Do not reopen them.

## Tests

- An event index and running minimums do not ship.
- Den rows that differ only by den number are merged.
- Outbreak rows equal but for place are one row.

## Done when

- [ ] `dex.encounters.raids` and `.outbreaks` answer for Sword, Shield, Scarlet and Violet.
- [ ] Tests above, type check and `bun run docs:check` pass
