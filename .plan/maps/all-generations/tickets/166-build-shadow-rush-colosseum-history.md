---
type: task
blocked_by: [153]
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/153-shadow-move-colosseum-history-report.md, ../assets/166-build-shadow-rush-colosseum-history-report.md]
---

# Build the Colosseum history of Shadow Rush

## Question

[Decide whether Shadow moves carry a Colosseum history](./153-shadow-move-colosseum-history.md) decided the shape. Build it.

## Answer

**Built.** `shadow-rush` has `history.colosseum`: `power` 90, `hpCut` 1/16 of the user's max HP, and `no-source` on `effect` and `shortEffect`. The top level stays XD's (power 55, no cost), and the Colosseum move index row and `granularity` carry the power. The other 17 Shadow moves have no `history`.

The build reads Bulbapedia's Shadow Rush page, and fails when it, the Shadow move page and Almar's Colosseum list disagree on the power, or Almar's has no Shadow Rush row. With either Bulbapedia page missing, `power` and `hpCut` are `no-source` in Colosseum and the build warns. ([report](../assets/166-build-shadow-rush-colosseum-history-report.md))

### Surfaced

None.

Timing: wall 46m, active 45m, user 0s, wait 26s, blocked 0s | implement 31m, audit 10m (2 rounds), record 3m | tools 97 (3 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 190k | cost $2.63 sonnet-5-6 + $0.02 haiku-5-5
