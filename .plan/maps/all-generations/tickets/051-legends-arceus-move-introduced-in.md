---
type: task
blocked_by: [025-presence-rosters]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/025-presence-rosters-report.md]
---

# Reconcile introducedIn of the 24 Legends: Arceus moves

## Question

[Build presence rosters](./025-presence-rosters.md) keeps 24 moves absent in Legends: Arceus because their `introducedIn` is 9, and spec check 20 forbids presence before `introducedIn`. The moves include Barb Barrage, Bleakwind Storm and Esper Wing, and 21 others show generation 9 as well. Find why `introducedIn` reads 9 for moves that Legends: Arceus's learnsets list, decide the right value or an exception for each, and fix the data or the check. Add a gap row if no source supplies the answer. See the 025 decision report for the 24 move IDs.
