---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Add the presence golden and gap rows

## Question

Split from [Build presence rosters](./025-presence-rosters.md), whose work in progress is on the master branch (see its `## Handoff` section). Add `tests/golden/presence.json` (and its `UNIT_TESTED` entry), a `buildPresence` test, and gap rows 24 and 34 in [gaps.md](../assets/gaps.md). No check matches gap rows to markers ([Settle the gap row check](./037-gap-row-check.md)). Do not touch `scripts/checks/presence.ts`; [Build the presence checks](./049-presence-checks.md) owns it.

Timing: wall 5m, active 3m, user 0s, wait 1m, blocked 0s | implement 2m, audit 2m (1 round) | tools 29 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 132k | cost $1.13 sonnet-5-5 + $0.01 haiku-5-5

## Answer

`tests/golden/presence.json` holds the rosters of a nine-group fixture built from the real `@pkmn` sources, and `tests/presence/build.test.ts` checks `buildPresence` against it, with the output schema, DLC copies, counts, an item conflict, the indexed-only report and the exception findings. The golden is in `UNIT_TESTED`, not the gate set. Gap rows for appearances (row 34), Colosseum and XD moves outside the Shadow scope (row 34) and formes with no learnset rows (row 24) already existed from [Model what exists in each game](./005-presence-per-game.md); they now name their Appendix A rows and stay `reported`. `scripts/checks/presence.ts` is untouched.

Council: approved in round 1 (claude 8, gemini 8, gpt 10). Report: [decision report](../assets/050-presence-golden-and-gaps-report.md).
