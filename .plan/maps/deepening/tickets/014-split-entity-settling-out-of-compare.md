---
type: task
blocked_by: [12]
claimed_by: wfm-deepening-master-1798100375
---

# Move forme and species settling out of compare.ts

## Question

Found by a one-off quality review of tickets 009 and 010 at `e3ce272`. The claims and line numbers (in `scripts/history/`) come from reading the code only, so check them first. The built data and findings must not change unless a fix to a wrong source name in a finding changes it, and say so if it does.

`compare.ts` does both comparing and settling in about 600 lines, while moves settle in `settleMoves.ts`. Move `settleOwn`, `fillPlace` and their constants to `settleEntities.ts`. Share the duplicated `pkmnSpecies` helper (`compare.ts:559`, `formeOverlays.ts:30`) on the way.

## Answer

`scripts/history/settleEntities.ts` holds `settleOwn`, `fillPlace`, their constants and the table reader `gameTables`; `compare.ts` compares and resolves the layers, then calls it, as it does `settleMoves`. The second copy of the `@pkmn` species lookup, in the special ability slot, now calls `pkmnSpecies` from `hiddenAbility.ts`. Built data and findings are unchanged.

Excluded: moving `HistoryInput`, `HistoryValues` or `SnapshotValues`, and any change to how granularity is recorded (ticket 013).

Timing: wall 23m, active 22m, user 47s, wait 0s, blocked 0s | setup 22m, audit 48s (1 round) | tools 50 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 158k | cost $1.21 sonnet-5-6 + $0.01 haiku-5-5
