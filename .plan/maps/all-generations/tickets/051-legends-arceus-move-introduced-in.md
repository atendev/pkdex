---
type: task
blocked_by: [025-presence-rosters]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/025-presence-rosters-report.md]
---

# Reconcile introducedIn of the 24 Legends: Arceus moves

## Question

[Build presence rosters](./025-presence-rosters.md) keeps 24 moves absent in Legends: Arceus because their `introducedIn` is 9, and spec check 20 forbids presence before `introducedIn`. The moves include Barb Barrage, Bleakwind Storm and Esper Wing, and 21 others show generation 9 as well. Find why `introducedIn` reads 9 for moves that Legends: Arceus's learnsets list, decide the right value or an exception for each, and fix the data or the check. Add a gap row if no source supplies the answer. See the 025 decision report for the 24 move IDs.

## Answer

**Cause.** `scripts/build/moves.ts` sets `introducedIn` to `@pkmn/dex`'s move `gen`, and `@pkmn/dex` derives that from the move number, so every move numbered 827 or higher reads 9. The 24 moves are exactly numbers 827 to 850. PokeAPI gives all 24 `generation_id` 8; across all 920 moves they are the only disagreements with `@pkmn`.

**Value.** 8 for all 24, no per-move exception. `tables/move-introduced-in.json` (generation 8, 24 move IDs, PokeAPI query and date cited) is loaded by `scripts/build/lib/moveIntroducedIn.ts` and applied in `buildMoves`. The build fails for a non-move, a repeated move, a missing source, a generation outside 1 to 9, or a move `@pkmn` already gives that generation (stale entry).

**Check.** Spec check 20 stays as written. `scripts/presence/sources.ts` drops the Legends: Arceus `introducedIn` cap, so the learnset moves are present: 176 moves, 0 check-20 violations across sword-shield, BDSP, legends-arceus, scarlet-violet and sun-moon. No gap row. No new tickets.

**Audit.** Council round 1: claude 8 APPROVE, gpt 9 APPROVE, gemini skipped (seat hung twice, dropped). `bun test tests` 814 pass, `bunx tsc --noEmit` clean.

Report: [051 decision report](../assets/051-legends-arceus-move-introduced-in-report.md).

Timing: wall 13m, active 8m, user 0s, wait 4m, blocked 0s | implement 4m, audit 2m (1 round), record 1m, handoff 4m | tools 86 (3 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 148k | cost $2.64 sonnet-5-5 + $0.01 haiku-5-5
