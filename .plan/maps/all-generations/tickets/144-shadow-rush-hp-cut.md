---
type: task
blocked_by: [136]
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:56:40Z
assets: [../assets/137-shadow-end-recoil-fraction-report.md]
---

# Fill Colosseum Shadow Rush's self HP cut from its Bulbapedia page

## Question

[Settle Shadow End's recoil fraction from XD's effect 48 text](./137-shadow-end-recoil-fraction.md) found that Colosseum's Shadow Rush also costs its user HP. Once [Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal](./136-shadow-half-sky-shed-schema-fields.md) adds the HP-cut field, read Shadow Rush's cost from its Bulbapedia page, cross-check it against PokeAPI's effect text, fill the field, and cover it with tests.

## Handoff

Branch `t3/shadow-rush-hp-cut`. Tag `wfm-all-generations-144-1797425899`. Audit round 1 was dispatched; the next council starts at round 2.

**Finding (decided, implemented).** Colosseum Rush's cost cannot be filled into `ShadowMove.hpCut`. The record is shared by Colosseum and XD and has no `history` (spec 9.2, tickets 005, 016, 012; `scripts/history/moveOverlays.ts:190`, strict `ShadowMoveSchema`). Its top level is XD's (power 55, no cost, per Bulbapedia). PokeAPI's Rush text names Hyper Mode (a Colosseum mechanic) beside XD's power 55 and gives no cost, so there is no cross-check. Sources for Colosseum: Bulbapedia Shadow Rush revision 4629696 and the Smogon guide, 1/16 of max HP rounded down, random ±1 on Bulbapedia's page. Evidence is in `assets/144-shadow-rush-hp-cut-research.md`.

**Done (uncommitted work is in the wip commit).** `docs/limitations.md` Colosseum bullet rewritten; test in `tests/build/shadow.test.ts` ("gives Shadow Rush no HP cut or recoil..."); evidence asset. `bun test tests/build/shadow.test.ts tests/history/bulbapediaShadow.test.ts`: 26 pass. `bun install --frozen-lockfile` already run.

**Round 1 (two seats, gpt skipped: Copilot credits 18).**
- claude: DISAPPROVE 7. Blocking: my claim that the 1/16 cost is "pinned by a test" is false; the test pins only that the page's Colosseum row names a cost (`recoil: true`, power 90) and the record has none. Fix: do not claim a pin, say in the report that the fraction is documented only. Minor 2: the `hpCut` undefined check would pass without the field; rebut with `src/records.ts:759` and the Shadow End test. Minor 3: no `history-conflicts.json` entry for the cost; decline, nothing compares it, the surfaced ticket owns it.
- gemini: DISAPPROVE 7. Blocking: "PokeAPI's text describes XD (Hyper Mode)" is wrong, Hyper Mode is Colosseum's; fixed in `docs/limitations.md` and the research asset (the text names a Colosseum mechanic beside XD's power and gives no cost either way). Minor: "rounded down" was credited to Smogon too; fixed, it is Bulbapedia's only. Both fixes are in the next commit and need a re-check. Re-dispatch both seats in round 2 with these rows.

**Left, in order.** Re-run the council (claude and gemini seats) on the current diff with the rebuttals above, until APPROVE (five rounds max, counting round 1). Write the decision report to `assets/144-shadow-rush-hp-cut-report.md`, skip unslop. Run deslop (the diff is two hunks). Write `## Answer` in this file, delete this Handoff section, run the Timing close, commit, push without force, return DONE.

**Surface in the report.** "Decide whether Shadow moves carry a Colosseum history (Rush power 90 and the 1/16 max-HP cost)" | grilling | blocked-by: none.

Files to read first: this file, the research asset, `docs/limitations.md` line 174, `tests/build/shadow.test.ts` near the new test.
