---
type: task
blocked_by: []
claimed_by:
assets: [../assets/180-side-game-missing-effect-fields-report.md]
---

# Keep `moveSnapshots.effect` and `moveSnapshots.shortEffect` out of the side-game missing fields

## Question

[Name the table-sourced species fields for the other side games](./176-granularity-side-game-species-fields.md) surfaced this. Keep those two fields out of the missing fields of `tables/side-game-fields.json`.

## Answer

The build report no longer counts markers in `moveSnapshots`, so `moveSnapshots.effect` and `moveSnapshots.shortEffect` leave the missing fields and the universe of `tables/side-game-fields.json`. `moveSnapshots` is the input of the `moves` file, which carries the same values as `move.effect` and `move.shortEffect`. `typeSnapshots`, the input of `types`, had the same fault and is left out too.

**Reason.** An intermediate step output is not a file, and counting it doubles the marker under a name no schema has.

**Excluded:** filtering the names in `sideGameFields.ts`, which would leave the build report doubled.

The table and `docs/limitations.md` are regenerated from a full build. ([report](../assets/180-side-game-missing-effect-fields-report.md))

Timing: wall 1h18m, active 1h18m, user 0s, wait 0s, blocked 0s | implement 1h14m, audit 4m (1 round) | tools 47 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 124k | cost $0.87 sonnet-5-6 + $0.01 haiku-5-5
