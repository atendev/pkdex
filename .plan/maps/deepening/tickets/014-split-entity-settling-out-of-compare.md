---
type: task
blocked_by: [12]
claimed_by: wfm-deepening-master-1798100375
---

# Move forme and species settling out of compare.ts

## Question

Found by a one-off quality review of tickets 009 and 010 at `e3ce272`. The claims and line numbers (in `scripts/history/`) come from reading the code only, so check them first. The built data and findings must not change unless a fix to a wrong source name in a finding changes it, and say so if it does.

`compare.ts` does both comparing and settling in about 600 lines, while moves settle in `settleMoves.ts`. Move `settleOwn`, `fillPlace` and their constants to `settleEntities.ts`. Share the duplicated `pkmnSpecies` helper (`compare.ts:559`, `formeOverlays.ts:30`) on the way.
