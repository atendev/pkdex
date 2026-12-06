---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the presence checks

## Question

Split from [Build presence rosters](./025-presence-rosters.md), whose work in progress is on the master branch (see its `

## Answer

`scripts/checks/presence.ts` holds Appendix A section B checks 20 to 23 and 28 to 31, the `availability` equality, the DLC byte-equality and the Z-A listing check, under ids `presence:20-before-introduced`, `21-availability`, `22-no-learnset-row`, `23-known-formes`, `28-ids`, `29-dlc-roster`, `30-roster-shape`, `31-shadow` and `za-listing`. They run from `buildPresence` in the pipeline's presence step, and `tests/presence/checks.test.ts` fails each one under its own ID. Check 22 counts a `learnsetFrom` borrow as a row and leaves the 23 known formes to check 23. Check 31 asserts the Shadow-move side only, because types have no roster and the Shadow type is derived from its moves. Check 30 resolves exception entries through the DLC's base game. The Z-A check passes when the roster holds the id, so Nihil Light's cited `present` entry excuses it, and Greninja-Bond sits in history-conflicts as `forme:greninja-bond:presence:legends-za`. The seven Platinum-debut formes are `unknown` entries for Diamond-Pearl. A real-data build may need more entries; that is measured in ticket 050, which owns the golden file and `gaps.md`.

Council: approved in round 2 (claude 8, gemini 9, gpt 9). Report: [decision report](../assets/049-presence-checks-report.md).

Timing: wall 18m, active 16m, user 0s, wait 2m, blocked 0s | implement 10m, audit 7m (2 rounds) | tools 83 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 159k | cost $3.18 sonnet-5-5 + $0.02 haiku-5-5
