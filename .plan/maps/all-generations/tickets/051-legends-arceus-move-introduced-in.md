---
type: task
blocked_by: [025-presence-rosters]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/025-presence-rosters-report.md]
---

# Reconcile introducedIn of the 24 Legends: Arceus moves

## Question

[Build presence rosters](./025-presence-rosters.md) keeps 24 moves absent in Legends: Arceus because their `introducedIn` is 9, and spec check 20 forbids presence before `introducedIn`. The moves include Barb Barrage, Bleakwind Storm and Esper Wing, and 21 others show generation 9 as well. Find why `introducedIn` reads 9 for moves that Legends: Arceus's learnsets list, decide the right value or an exception for each, and fix the data or the check. Add a gap row if no source supplies the answer. See the 025 decision report for the 24 move IDs.

## Handoff

Branch `t3/legends-arceus-move-introduced-in`, pushed. Tag `wfm-all-generations-051-1796511338`.

**Done (all committed, no WIP):** the build and tests are finished. `tables/move-introduced-in.json` (24 moves to generation 8, PokeAPI cited), `scripts/build/lib/moveIntroducedIn.ts`, `buildMoves` applies it with stale checks, `scripts/presence/sources.ts` drops the Legends: Arceus cap, tests updated and added, CHANGELOG line. `bun test tests` passed (809 pass before the new tests; the touched files pass), `bunx tsc --noEmit` clean. Decision report drafted at `assets/051-legends-arceus-move-introduced-in-report.md`.

**Audit, round 1 (1 round used):** claude 8 APPROVE (2 minor, both fixed in 4be997b), gpt 9 APPROVE (none). gemini seat (`gemini-4-neon`, antigravity) hung for 14 minutes with no reply and was cancelled. That is one seat failure, not a round.

**Left, in order:**
1. Retry the gemini seat once with the same brief (`/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-8bb6639d-e4f70515822777cd/7712f067-fda4-4ffa-a324-28395a8a3800/scratchpad/brief.txt`, replace SEAT; diff file `.../051.diff` is from before 4be997b, regenerate with `git diff c2757bc~1 HEAD -- . ':!.plan'`). If it fails again, drop the seat as skipped (auto mode) and approve with claude and gpt.
2. Fill the report's Audit section with the final scores, then run the Timing close (`wf-time.py close --slug all-generations --ticket 051 --name 'Reconcile introducedIn of the 24 Legends: Arceus moves' --ticket-file <ticket>`).
3. Add `## Answer` to this ticket (cause, value 8, table plus stale checks, cap dropped, no gap row, no new tickets), delete this Handoff section, commit, push, return DONE. No PR (repo has none). Leave map.md alone. Decisions line for the master: "Reconcile introducedIn of the 24 Legends: Arceus moves — @pkmn derives gen 9 from move numbers 827 to 850 while PokeAPI says 8; `tables/move-introduced-in.json` ships introducedIn 8 for the 24, stale entries fail the build, and Legends: Arceus lists them present."

**Files to read first:** `scripts/build/moves.ts`, `tables/move-introduced-in.json`, the report.
