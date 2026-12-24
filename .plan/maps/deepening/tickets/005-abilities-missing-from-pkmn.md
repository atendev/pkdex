---
type: research
blocked_by: []
claimed_by: wfm-deepening-master-1798100375
---

# Does any ability silently keep the current value when `@pkmn` lacks it?

## Question

When `@pkmn` has no entry, the ability writer keeps the snapshot (`scripts/history/abilityOverlays.ts:30`), while the item writer writes `no-source` before generation 9 (`itemOverlays.ts:81-87`). Find whether any ability in a group's roster hits this. If one does, add a task ticket to fix it.
