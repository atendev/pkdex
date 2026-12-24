---
type: task
blocked_by: []
claimed_by:
---

# Accept the Colosseum move presence shrink

## Question

[Keep `moveSnapshots.effect` and `moveSnapshots.shortEffect` out of the side-game missing fields](./180-side-game-missing-effect-fields.md) surfaced this. Ticket 181 took `presence.colosseum.moves` from 18 to 1. Without an entry in `exceptions/shrink-acceptance.json`, CI and release builds fail validation.
