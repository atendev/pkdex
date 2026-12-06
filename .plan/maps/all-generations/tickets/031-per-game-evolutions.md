---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build per game evolutions

## Question

Rename `versionGroups` to `recordedIn` and `current` to `isDefault`, store `absentIn`, add the shared edge-status derivation, the mod pruning and reference checks, `exceptions/evolution-source-errors.json` with the Feebas row, and the five evolution history facts. File the PokeAPI error only after asking the user. Read [spec.md](../spec.md) section 7, and Appendix A section D.

Constraint from 055: `exceptions/evolution-source-errors.json` must load through `loadExceptions` and call `allows` per row, or the stale-entry check reports every entry stale.


## Handoff

Branch `t3/per-game-evolutions-h2` (forked from h1; its worktree is the one at `t3-9936543a-acfe9757368ccd7d`, so a new thread forks `-h3` from it). Audit round 0, no council yet. Tag `wfm-all-generations-031-1796511338`. Second handoff, at 150k context.

Surfaced for master (do not file, report only): the Feebas/BDSP Meteorite PokeAPI error, citing the exceptions row (task). A full-data build may hit more rows like the spritzee>aromatisse Sachet row recorded in black-white (check 61, excused in `exceptions/history-conflicts.json`).

Done (all committed, wip): all build, schema, checks 60 and 61, `src/evolutionStatus.ts`, `exceptions/evolution-source-errors.json`; all 931 tests pass, `tsc` clean; docs:schema, api-report and fingerprint regenerated (`--check` passes); `evolution` kind in `scripts/checks/historyFacts.ts` with five facts in `tests/golden/history-facts.json` (the fixture build gate holds them); new tests in `tests/build/evolutionHistory.test.ts` and `tests/history/facts.test.ts`; CONTEXT.md terms Absent in and Evolution status; gap row 67 already matches (no edit needed). `toId` lint fixed by using `toID` from `@pkmn/dex`.

Left, in order:
1. Council audit (full 3 seats, round 1) on the diff vs `wayfinder/all-generations-master` (save it to a scratchpad file). Judge against the ticket's question and Appendix A rows 59 to 67 in spec.md.
2. Decision report `.plan/maps/all-generations/assets/031-per-game-evolutions-report.md` (no unslop). Note in it: build report fact 66 (549 evolutions, 653 methods, 643 one tag, 53 `scarlet-violet`) is not confirmed, because only fixtures are available here; the master's full build should confirm. Say that the Feebas error is surfaced, not filed. Say that the fingerprint was regenerated here and the master regenerates it after merging 054.
3. Commit, push (no force), PR against `wayfinder/all-generations-master`, link it.
4. Resolution into the ticket, remove this section, Timing close (`wf-time.py close --slug all-generations --ticket 031`), commit, push, return DONE.

Read first: `git diff wayfinder/all-generations-master --stat`, scripts/checks/historyFacts.ts, src/evolutionStatus.ts, scripts/build/evolutionMods.ts.
