---
type: task
blocked_by: []
claimed_by:
assets: [../assets/169-fill-arceus-effect-numbers-report.md]
---

# Fill the numbers of the Legends: Arceus moves with no `@pkmn` entry

## Question

[Fill Legends: Arceus effect numbers from the per-move pages](./169-fill-arceus-effect-numbers.md) surfaced 24 Legends: Arceus moves that have no `@pkmn` entry. Fill their power, accuracy, PP and crit ratio from the sources already approved, and report what none of them supplies.

Timing: wall 15m, active 14m, user 0s, wait 1m, blocked 0s | implement 13m, audit 2m (1 round) | tools 54 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 179k | cost $1.54 sonnet-5-6 + $0.01 haiku-5-5

## Answer

Built. The 24 moves take `power`, `accuracy` (Serebii's attacks page) and `pp` (PKHeX) in `legends-arceus`. `critRatio` is 2 for Ceaseless Edge, Dire Claw and Stone Axe (Bulbapedia's per-move pages, `Crit. stage +1`), and Esper Wing already held 2.

No source supplies the crit ratio of the other 20, which ship `no-source` (row in [gaps.md](../assets/gaps.md)).

The 24 still ship no `styles`, and their `effect` and `shortEffect` in this group are the top-level texts.

Council: round 1 approved, claude 8, gemini 9 (gpt skipped). Report: [decision report](../assets/171-arceus-moves-without-pkmn-entry-report.md).
