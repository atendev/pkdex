---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:05:00Z
assets: [../assets/121-arceus-move-effects-report.md]
---

# Fail the build on a Serebii and Bulbapedia reading conflict

## Question

[Fill Legends: Arceus move effects from Serebii and Bulbapedia](./121-arceus-move-effects.md) ships an effect only where both web sources agree, and drops it where they differ. The build does not record the disagreement. Add a build check that fails on a disagreement between the two readings, writes it as an entry in `exceptions/history-conflicts.json` (the shape the other source conflicts use) so a person decides the winner, and tests it.

## Answer

The build now fails on a Serebii and Bulbapedia disagreement over a Legends: Arceus move's effect sentences, and a person records the call in `exceptions/history-conflicts.json`.

- `arceusReadings` (`scripts/history/moveOverlays.ts`) returns `comparisons` in place of the id list `conflicts`: one `Comparison` for each move whose readings `agreeReadings` calls a conflict (both sources list it, and one reads it while the other cannot, or both read and differ). Key `move:<id>:effects:legends-arceus`, `a` is Serebii's reading and `b` Bulbapedia's (read flag, statuses, named fields).
- The `moves-history` step runs them through `checkConflicts` and outputs `arceusEffectFindings`, so the failure is `history:conflict` with both readings in the message, an entry of the existing shape excuses it, and the stale gate fails an entry that excuses nothing. The move stays `no-source` either way.
- The build does not write the entry: no check writes a committed exception file and the entry needs a person's reason. The failure names the key. No entry ships: the live read has 0 conflicts.
- Tests in `tests/history/arceusEffects.test.ts`; docs in ADR 0005 (ticket 121 update), `docs/maintaining.md` and the changelog. Suite 1620 pass, 0 fail; `tsc` clean.

Council: round 1 approved, claude 8, gemini 9 (gpt skipped, Copilot credits 18). Report: [the report](../assets/133-reading-conflict-check-report.md).

Timing: wall 9m, active 7m, user 0s, wait 2m, blocked 0s | implement 6m, audit 2m (1 round) | tools 35 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 131k | cost $1.27 sonnet-5-5 + $0.01 haiku-5-5
