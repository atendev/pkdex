---
type: task
blocked_by: []
claimed_by: wfm-deepening-master-1798100375
---

# Give presence rosters one type and one placement rule

## Question

The roster shape is declared separately in `scripts/history/entityGate.ts:5`, `moveOverlays.ts:152`, `formeOverlays.ts:22`, `scripts/checks/evolutions.ts:111` and `src/viewEntities.ts:16`. The "species is placed if any forme is" rule is written twice (`formeOverlays.ts:226-227`, `scripts/pipeline/manualFill.ts:128-130`). Give the gate file the one roster shape and the placement rule, and have callers use them. The item writer's three-state move check (`itemOverlays.ts:49-55`) keeps treating "unknown" apart from "present". The built data must not change.
