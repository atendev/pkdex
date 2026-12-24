---
type: grilling
blocked_by: [1]
claimed_by: wfm-deepening-master-1798100375
---

# Which module owns source precedence for move and forme values?

## Question

`scripts/history/compare.ts` layers sources and compares table values, then the writers apply precedence again (`formeOverlays.ts:147-156`, `moveOverlays.ts:314`). Z-A move power and type are laid on in both (`compare.ts:269`, `moveOverlays.ts:293`). Decide whether one module should decide value, source and disagreements, keeping the order of ADR 0004 and 0005, and add the build tickets. Also settle whether `put` (`formeOverlays.ts:141-143`) and the Colosseum species branch (`:242-243`) may leave a stale overlay when a higher source equals the snapshot.
