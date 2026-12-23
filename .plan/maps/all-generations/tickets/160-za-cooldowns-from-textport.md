---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/135-za-duration-frame-range-columns-report.md, ../assets/160-za-cooldowns-from-textport-report.md]
---

# Source Z-A cooldowns from the za-textport dump

## Question

[Add the Z-A duration, frame and range columns](./135-za-duration-frame-range-columns.md) made Z-A cooldowns match the za-textport shot table. Make that dump their source and report any value that moves.

## Answer

The za-textport dump's shot table (`WazaRecastTime`) is now the source of `Move.cooldown` and `MoveVariant.cooldown`. Bulbapedia's cooldown column is no longer read. A variant still ships only where the page's power agrees with the dump's.

No value moves: on the pinned dump and page revision 4682830, 340 base cooldowns, 340 Plus Move and 104 Rogue variants are identical under the old and new rules, and the same 7 Rogue moves hold `no-source`.

Council: round 2 approved, claude 8, gemini 10 (gpt skipped, Copilot credits 17). Two minor problems declined. [Report](../assets/160-za-cooldowns-from-textport-report.md).

Timing: wall 9m, active 7m, user 0s, wait 1m, blocked 0s | setup 9m | tools 46 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 160k | cost $1.18 sonnet-5-6 + $0.01 haiku-5-5
