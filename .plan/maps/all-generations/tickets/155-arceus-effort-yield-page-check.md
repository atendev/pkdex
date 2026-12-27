---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/148-arceus-effort-yield-present-report.md, ../assets/155-arceus-effort-yield-page-check-report.md]
---

# Read Bulbapedia's Effort values page to flip Legends: Arceus `effortYield` to `present`

## Question

[Prove Legends: Arceus `effortYield` present from PKHeX's table](./148-arceus-effort-yield-present.md) found that PKHeX's table alone proves nothing, because Let's Go's table also yields effort points. Bulbapedia's Effort values page says Arceus still adds effort values. Add a build check that reads that page and flips the `legends-arceus` `effortYield` state to `present` only when the page says so, with tests and docs.

## Answer

`legends-arceus` `effortYield` is `present`. The new check `mechanics:arceus-effort-values` reads Bulbapedia's Effort values page (page id `effortValues`, API only) and fails the build once its Generation VIII section no longer says that effort values are gained in Legends: Arceus.

The flip turns on the PKHeX-vs-PokeAPI effort comparison for the game, so 17 differences are recorded in `exceptions/history-conflicts.json`, and PKHeX's table wins. A forme with no table row still gets `no-source`, never PokeAPI's yield. Shipped forme data does not change in the fixture build.

Excluded: proving the state from PKHeX's table alone (ticket 148), and filling Arceus from PokeAPI. No full build was run, so the CI build is the first to compare live PokeAPI data.

See the [decision report](../assets/155-arceus-effort-yield-page-check-report.md).

Timing: wall 10m, active 9m, user 0s, wait 1m, blocked 0s | implement 7m, audit 2m (3 rounds) | tools 58 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 187k | cost $1.52 sonnet-5-6 + $0.01 haiku-5-5
