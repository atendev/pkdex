---
type: task
blocked_by: [174]
claimed_by:
---

# Ship `no-source` effect texts for the 24 Legends: Arceus moves with no `@pkmn` entry

## Question

[Decide the Legends: Arceus effect texts of the 24 moves with no `@pkmn` entry](./174-arceus-effect-text-moves-without-pkmn-entry.md) surfaced this. Build what its Answer says.

## Answer

Built. All 24 moves hold a `no-source` marker for `effect` and `shortEffect` in their `legends-arceus` history. `buildMoveHistory` now lets every field of `UNSOURCED_MOVE_FIELDS` through for a move with no `@pkmn` entry. Added a unit test, a Shelter row in `tests/golden/history-facts.json`, the `docs/limitations.md` sentence and a changelog line.

**Why.** Spec section 2.1 rule 5, as [ticket 174](./174-arceus-effect-text-moves-without-pkmn-entry.md) decided. A fixture build changed exactly these 24 move files, and only by the two markers. The full build was not run.

**Excluded.** A version bump (release is on hold) and any text of pkdex's own or from web pages.

Timing: wall 11m, active 11m, user 0s, wait 0s, blocked 0s | implement 8m, audit 1m (1 round) | tools 27 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 116k | cost $0.68 sonnet-5-6 + $0.01 haiku-5-5
