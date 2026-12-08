---
type: task
blocked_by: [018-game-view-and-strict-options]
claimed_by: wfm-all-generations-master-1796607065
assets: [assets/072-index-rows-introduced-in-report.md]
---

# Add introducedIn to the forme and move index rows

## Question

Forme and move index rows carry no `introducedIn`, so a view's lists read each `unknown` record to place it. Add the field to those index rows and have the view use it. Found by [Build the game view and strict options](./018-game-view-and-strict-options.md).

## Answer

**Decision.** Forme and move index rows carry `introducedIn`, and `formes.list` and `moves.list` filter on it, on the dex and on a view. A forme row holds the forme's own value, which can be later than its species'.

**View.** It places rows from the index alone. `dropFuture` and its record reads are gone.

**Excluded.** No `schemaVersion` change, since the field is additive. `speciesStanding` and `typeStanding` are unchanged. No new tickets.

**Audit.** Council round 1 APPROVE: claude 8, gemini 8, gpt 10. `bun test` 1113 pass, 12 skip, 0 fail; typecheck, docs:check and fingerprint `--check` pass.

Report: [072 decision report](../assets/072-index-rows-introduced-in-report.md).

Timing: wall 13m, active 12m, user 0s, wait 45s, blocked 0s | implement 7m, audit 1m (1 round), record 2m, handoff 45s | tools 100 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 160k | cost $2.28 sonnet-5-5 + $0.01 haiku-5-5
