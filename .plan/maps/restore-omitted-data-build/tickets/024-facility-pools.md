---
type: task
blocked_by: [002-loading-and-limits, 007-missing-items, 022-trainers-bulbapedia]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T04:42:38Z
---

# Ship battle facility pools

## Question

15 files under `battle-facilities/`, `dex.battleFacilities`, built from Bulbapedia with pret as check and source for two Battle Tents.

Implements: [How battle facility pools ship](../../restore-omitted-data/tickets/029-battle-facility-pool-shape.md). Read their Answers. Do not reopen them.

## Tests

- The EV rule turns 252 into 255 only where the game's code confirms it, with a count.
- Emerald trainers that cross the high-tier mark get two pools.
- A set joins on forme, moves, then item; an unrecorded conflict fails.

## Done when

- [ ] All 15 files ship and the index is generated from them.
- [ ] Tests above, type check and `bun run docs:check` pass
