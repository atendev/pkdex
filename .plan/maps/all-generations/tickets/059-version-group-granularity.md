---
type: task
blocked_by: [027-move-history, 028-forme-species-history, 029-ability-item-history]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Write version group granularity to version-groups.json

## Question

Write `granularity` on each record in `version-groups.json`, once move, forme and ability and item history exist. Surfaced by [Build move history](./027-move-history.md).

## Handoff

Branch `t3/version-group-granularity-1`, work at 2dd7b99 (plus the handoff commit). Council round 1 dispatched; next is round 2.

Done: the whole implementation, tests, fingerprint, decision report (`assets/059-version-group-granularity-report.md`). Full suite 1027 pass with 2 stale assertions, both rewritten and rerun green; tsc clean.

Round 1: gpt APPROVE 9 (no problems). gemini: no reply before the handoff, so seat it again. claude DISAPPROVE 7:
1. blocking, open: the real build fails (check 22), so real `version-groups.json` granularity was never produced or checked.
2. minor: call the Swift data change out in the commit message. Rebut: commit 43c1505 says it.
3. minor: the 60 s test timeout is unexplained. Rebut: report decision 8.

Left, in order:
1. For problem 1, produce real granularity in a scratch way (do not commit it): e.g. temporarily add `present`/`unknown` rows for the 4 formes, or dump `versionGroups` from a script. Check the keys are history fields and `legends-arceus` has no `move.pp`. A fetched source cache may still be at `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-5692ed78-6f0fdaddbd1d5c69/6d0cbf14-d453-405c-884f-5ae3ada0fef2/scratchpad/cache` (use `--cache <it> --offline`). The check 22 errors predate this ticket.
2. Council round 2 (all three seats; diff `git diff 8103b87 HEAD -- . ':!.plan'`).
3. Report Audit section, timing close, resolution, delete this section, push, PR to `wayfinder/all-generations-master`.

Read first: the report, then `scripts/history/versionGroupGranularity.ts`.
