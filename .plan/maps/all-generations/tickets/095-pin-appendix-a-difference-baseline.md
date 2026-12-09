---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796806490
assets: [../assets/034-history-docs-and-report-report.md, ../assets/095-baseline-unit.md, ../assets/095-pin-appendix-a-difference-baseline-report.md]
---

# Pin the unit of the Appendix A difference baseline and compare it with the report's Changes column

## Question

The build report's `History and presence` section counts changes between every consecutive version group (move power reads 1,059, forme abilities 2,614), and `spec.md` Appendix A has a baseline (move power 336, item price 24) whose unit is not stated. Only item price compares directly (23 against 24). Pin the unit of the Appendix A baseline, then compare it with the report's Changes column and either reconcile the two or record why they differ. Found by [Finish history docs and the build report](./034-history-docs-and-report.md).

## Answer

The baseline counts (record, generation) pairs for Gens 1 to 8, where the record exists in that generation (`@pkmn/data` `Generations`) and its value differs from the Gen 9 value of the same ID. It is neither distinct records nor changes between consecutive version groups. The original scripts are lost, so the unit is recovered by fit: the rule reproduces egg groups 44, types 85, target 38, priority 37 and Fling 3 exactly and the others to within about 5 percent, and the pair counts are identical on `@pkmn` 0.10.11, 0.10.15 and 0.11.2. Flags (404 against 321) and move type (116 against 132) are not recovered, and the spec says so. Item price is PokeAPI `itemprice` rows per (item, version group): 291 rows for 24 items, reproduced from the source cache.

The report's Changes column counts transitions between consecutive groups in release order over all 32 groups, counts a change into or out of a missing marker (move power: 897 of 1,059 involve a marker, 162 are value to value, 323 cross generations) and so does not convert to the baseline unit. The two stay different counts. Spec Appendix A row 95 states the unit, and the report's Differences sentence (`scripts/pipeline/historyReport.ts`) no longer points at Appendix A. The comparison, the shipped overlays in the baseline unit and the recorded run output are in [the asset](../assets/095-baseline-unit.md), with four `095-baseline-*` scripts. The Natural Gift gap (shipped 262 pairs against 171) is untraced. Decision report: [095 report](../assets/095-pin-appendix-a-difference-baseline-report.md).

Council: gpt 9, claude 8 approve on round 3 (claude 7 on round 2 for an unshown item price unit, fixed); the gemini seat never replied in two rounds and was cancelled.

Timing: wall 30m, active 14m, user 0s, wait 45s, blocked 0s | setup 9m, audit 6m (2 rounds) | tools 122 (7 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 153k | cost $3.46 sonnet-5-5 + $0.02 haiku-5-5
