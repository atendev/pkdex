---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Add the presence golden and gap rows

## Question

Split from [Build presence rosters](./025-presence-rosters.md), whose work in progress is on the master branch (see its `## Handoff` section). Add `tests/golden/presence.json` (and its `UNIT_TESTED` entry), a `buildPresence` test, and gap rows 24 and 34 in [gaps.md](../assets/gaps.md). No check matches gap rows to markers ([Settle the gap row check](./037-gap-row-check.md)). Do not touch `scripts/checks/presence.ts`; [Build the presence checks](./049-presence-checks.md) owns it.
