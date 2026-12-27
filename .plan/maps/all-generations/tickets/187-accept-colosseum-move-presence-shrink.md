---
type: task
blocked_by: []
claimed_by:
---

# Accept the Colosseum move presence shrink

## Question

[Keep `moveSnapshots.effect` and `moveSnapshots.shortEffect` out of the side-game missing fields](./180-side-game-missing-effect-fields.md) surfaced this. Ticket 181 took `presence.colosseum.moves` from 18 to 1. Without an entry in `exceptions/shrink-acceptance.json`, CI and release builds fail validation.

## Answer

**Accepted.** `exceptions/shrink-acceptance.json` gains `presence.colosseum.moves:-17`, because [ticket 181](./181-build-colosseum-shadow-move-absence.md) made the 17 Shadow moves other than Shadow Rush absent in Colosseum. A full build against the committed manifest passes with the entry and fails on that one error without it. The determinism test now leaves shrink acceptances out of its stale list, since a fixture build has no previous manifest.

Excluded: refreshing `manifests/`. After the next refresh the entry matches nothing and is only reported as stale.

Audit APPROVE at round 1 ([report](../assets/187-accept-colosseum-move-presence-shrink-report.md)).

Timing: wall 47m, active 47m, user 0s, wait 0s, blocked 0s | implement 10m, audit 37m (1 round) | tools 32 (0 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 113k | cost $0.76 sonnet-5-6 + $0.00 haiku-5-5
