---
type: task
blocked_by: [183]
assets: [../assets/185-ship-arceus-strong-critical-stage-report.md]
claimed_by:
---

# Ship the Strong style's critical hit stage

## Question

[Should Arceus styles carry effect chances and turns?](./170-arceus-style-effect-chances.md) surfaced this. Fifteen Legends: Arceus moves get +2 critical hit stage in the Strong style.

## Answer

The 15 moves ship `Move.styles.critRatio` `{ agile: 2, strong: 3 }` (stage plus one, like the top-level `critRatio`) in the `legends-arceus` history, from Bulbapedia's per-move pages. Ticket 170's style rules apply: the value stands only beside a top-level `critRatio`, and Serebii's Strong rate (50% on the 11 moves it covers) can veto the Strong value; it vetoes none. [Report](../assets/185-ship-arceus-strong-critical-stage-report.md).

Timing: wall 17m, active 17m, user 0s, wait 0s, blocked 0s | setup 2m, implement 14m, audit 41s (1 round) | tools 47 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 168k | cost $1.34 sonnet-5-6 + $0.01 haiku-5-5
