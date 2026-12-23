---
type: task
blocked_by: [151]
claimed_by:
assets: [../assets/151-za-cooldown-unit-report.md, ../assets/168-za-cooldown-unit-docs-report.md]
---

# Name seconds as the unit of the Z-A cooldown in the docs

## Question

[Settle the unit of the Z-A cooldown](./151-za-cooldown-unit.md) settled the unit on community evidence only. Name it in the docs with that qualifier.

## Answer

The docs name seconds as the unit of the Z-A cooldown, on community evidence only. The `Move.cooldown` TSDoc (and so the schema page and API report) says it is the base cooldown in seconds and not from an official source. `docs/limitations.md` has a new section, "Legends: Z-A cooldown unit", with the two sources, the Speed and Drowsy rules, and that seconds is an inference for the Plus Move and Rogue variants. The two unreleased CHANGELOG lines are updated. No data or schema changed, and the units of `duration` and `range` stay unknown.

Council: round 1 approved, claude 8, gemini 8 (gpt skipped). Two minor problems declined. [Report](../assets/168-za-cooldown-unit-docs-report.md).

Timing: wall 7m, active 6m, user 0s, wait 59s, blocked 0s | setup 4m, audit 2m (1 round) | tools 32 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 108k | cost $0.64 sonnet-5-6 + $0.01 haiku-5-5
