---
type: task
blocked_by: [138]
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/138-arceus-evyield-did-not-exist-report.md]
---

# Regenerate `tables/side-game-fields.json` and the side-game table in `docs/limitations.md`

## Question

[Should Legends: Arceus `evYield` be `did-not-exist` instead of `no-source`?](./138-arceus-evyield-did-not-exist.md) fixed the `evYield` claims for `legends-arceus`, but the generated side-game table in `docs/limitations.md` and `tables/side-game-fields.json` probably still list `forme.evYield` as missing for it. Both need a full online build, which a child worktree lacks. Run the build, commit the refreshed files and say whether any other row moved. Fold in ticket 130's manifest refresh if the same build covers it.

## Answer

Done in `9d903dc`, in the same build as [Refresh the NOTICE and meta.json hashes in the build manifest](./130-refresh-notice-and-meta-hashes.md). `legends-arceus` no longer lists `forme.evYield` as missing.

Other rows moved too. `legends-arceus` also lost `forme.abilities`, `move.pp` and `species.eggGroups` from missing and gained `move.styles`. `lets-go-pikachu-lets-go-eevee` and `legends-za` also changed. The other four groups keep their own and missing lists and only gain the 12 new fields as inferred. Details are in [the decision report](../assets/130-refresh-notice-and-meta-hashes-report.md).
