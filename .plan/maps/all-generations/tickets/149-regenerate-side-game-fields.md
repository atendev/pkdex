---
type: task
blocked_by: [138]
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/138-arceus-evyield-did-not-exist-report.md]
---

# Regenerate `tables/side-game-fields.json` and the side-game table in `docs/limitations.md`

## Question

[Should Legends: Arceus `evYield` be `did-not-exist` instead of `no-source`?](./138-arceus-evyield-did-not-exist.md) fixed the `evYield` claims for `legends-arceus`, but the generated side-game table in `docs/limitations.md` and `tables/side-game-fields.json` probably still list `forme.evYield` as missing for it. Both need a full online build, which a child worktree lacks. Run the build, commit the refreshed files and say whether any other row moved. Fold in ticket 130's manifest refresh if the same build covers it.
