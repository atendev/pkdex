---
type: research
blocked_by: []
claimed_by: wfm-deepening-master-1798100375
---

# Does any ability silently keep the current value when `@pkmn` lacks it?

## Question

When `@pkmn` has no entry, the ability writer keeps the snapshot (`scripts/history/abilityOverlays.ts:30`), while the item writer writes `no-source` before generation 9 (`itemOverlays.ts:81-87`). Find whether any ability in a group's roster hits this. If one does, add a task ticket to fix it.

## Answer

No ability needs a fix, so no task ticket. Eight generation 9 abilities that `@pkmn` holds only as `Future` (aura-guard, dragonize, eelevate, fire-mane, mega-sol, piercing-drill, special-order, spicy-spray) do keep the snapshot. The item writer also keeps it in generation 9, and the kept text and flags equal `@pkmn`'s. Before generation 9, where the item writer writes `no-source`, no ability lacks an entry.

Excluded: a `no-source` branch and a test for the ability writer's missing-entry path, since no ability reaches it today. Details: [research](../assets/005-abilities-missing-from-pkmn-research.md), [decision report](../assets/005-abilities-missing-from-pkmn-report.md).

Timing: wall 5m, active 5m, user 0s, wait 0s, blocked 0s | research 4m, audit 48s (2 rounds) | tools 68 (47 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 91k | cost $0.51 sonnet-5-6 + $0.06 haiku-5-5
