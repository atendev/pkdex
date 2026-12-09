---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796806490
assets: [../assets/034-history-docs-and-report-report.md]
---

# Pin the unit of the Appendix A difference baseline and compare it with the report's Changes column

## Question

The build report's `History and presence` section counts changes between every consecutive version group (move power reads 1,059, forme abilities 2,614), and `spec.md` Appendix A has a baseline (move power 336, item price 24) whose unit is not stated. Only item price compares directly (23 against 24). Pin the unit of the Appendix A baseline, then compare it with the report's Changes column and either reconcile the two or record why they differ. Found by [Finish history docs and the build report](./034-history-docs-and-report.md).

## Handoff

Branch `t3/pin-appendix-a-difference-baseline`. Last audit round: 1 (round count carries; next council is round 2). Tag `wfm-all-generations-095-1796806490`.

Done, committed as `wip:`:
- Unit pinned: (record, generation) pairs, Gens 1 to 8, record exists in the generation (`@pkmn/data` `Generations`), value differs from Gen 9 (`Dex.forGen(9)`). Exact on egg groups 44, types 85, target 38, priority 37, Fling 3; within 5 percent on most others; flags 404 vs 321 and move type 116 vs 132 not recovered. Identical on @pkmn 0.10.11, 0.10.15, 0.11.2.
- Spec Appendix A row 95 states the unit; `scripts/pipeline/historyReport.ts:153` sentence says Changes does not compare with Appendix A (item price counted in rows).
- `assets/095-baseline-unit.md` (unit, shipped overlays in that unit, Changes split: move power 1,059 = 162 value-to-value + 897 marker-involved, 323 cross-generation; recorded run output) plus three scripts `095-baseline-*`.
- Checks passed before the fixes: 1206 tests, typecheck, docs:check, fingerprint (re-run after the two small edits, docs:check at least).

Left, in order:
1. Re-run `bun test --timeout 30000 tests/pipeline tests/history`, `node_modules/.bin/tsc -p tsconfig.build.json`, `bun run docs:check`.
2. Council round 2 (all three seats; gemini seat never replied, cancelled). Write diff to `.cache/095.diff`.
3. Write decision report to `assets/095-pin-appendix-a-difference-baseline-report.md`, commit, push (no force), record `## Answer` in this ticket, run Timing close, remove this section, return DONE with Decisions line.

Council round 1: claude 7 DISAPPROVE (spec overstated the pin, run output absent: both fixed by wording and the recorded run output), gpt 6 DISAPPROVE (report sentence misled on item price: fixed), gemini no reply. Minor declined: Natural Gift gap (shipped 262 vs 171) untraced.

Files to read first: the asset md, spec.md row 95, historyReport.ts:153.

Surfaced candidates: none yet.
