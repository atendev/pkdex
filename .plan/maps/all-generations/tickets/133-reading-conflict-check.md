---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:05:00Z
assets: [../assets/121-arceus-move-effects-report.md]
---

# Fail the build on a Serebii and Bulbapedia reading conflict

## Question

[Fill Legends: Arceus move effects from Serebii and Bulbapedia](./121-arceus-move-effects.md) ships an effect only where both web sources agree, and drops it where they differ. The build does not record the disagreement. Add a build check that fails on a disagreement between the two readings, writes it as an entry in `exceptions/history-conflicts.json` (the shape the other source conflicts use) so a person decides the winner, and tests it.
