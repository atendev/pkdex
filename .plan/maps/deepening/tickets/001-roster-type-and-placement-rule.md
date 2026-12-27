---
type: task
blocked_by: []
claimed_by: wfm-deepening-master-1798100375
---

# Give presence rosters one type and one placement rule

## Question

The roster shape is declared separately in `scripts/history/entityGate.ts:5`, `moveOverlays.ts:152`, `formeOverlays.ts:22`, `scripts/checks/evolutions.ts:111` and `src/viewEntities.ts:16`. The "species is placed if any forme is" rule is written twice (`formeOverlays.ts:226-227`, `scripts/pipeline/manualFill.ts:128-130`). Give the gate file the one roster shape and the placement rule, and have callers use them. The item writer's three-state move check (`itemOverlays.ts:49-55`) keeps treating "unknown" apart from "present". The built data must not change.

## Answer

`scripts/history/entityGate.ts` now provides the roster types (`Roster`, `GroupRoster`, `Rosters`) and both placement rules, `hasOverlayPlace` and `hasSpeciesPlace`. The build's readers use them. `Roster` and `GroupRoster` are declared in `src/evolutionStatus.ts`, since the published library cannot import from `scripts/`, and the gate re-exports them.

Excluded: the presence writer's mutable types, the zod schema and the item writer's three-state move check.

The built data is unchanged: a full data build before and after wrote 13287 byte-identical files. Report: [001 report](../assets/001-roster-type-and-placement-rule-report.md).

Timing: wall 33m, active 33m, user 0s, wait 0s, blocked 0s | setup 47s, implement 6m, audit 1m (2 rounds), fix 20m, gate 4m | tools 52 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 158k | cost $1.32 sonnet-5-6 + $0.01 haiku-5-5
