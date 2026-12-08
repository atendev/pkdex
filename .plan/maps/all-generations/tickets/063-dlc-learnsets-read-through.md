---
type: task
blocked_by: [061-mega-dimension-za-learnsets]
claimed_by: wfm-all-generations-master-1796607065
assets: [assets/061-mega-dimension-za-learnsets-report.md, assets/063-dlc-learnsets-read-through-report.md]
---

# Serve DLC learnsets from the base game

## Question

Surfaced by [Decide whether Mega Dimension serves the Z-A learnsets](./061-mega-dimension-za-learnsets.md). Ship the DLC-to-group mapping in `version-groups.json`, written from `DLC_BASE`, with a name that follows `CONTEXT.md` and a glossary entry. Resolve it in `src/learnsets.ts` so `learnsets.get` and `moves.learners` with a DLC group read the base game's rows and report that group in `versionGroup`. `machines.get` keeps the DLC table.

Add build checks that every DLC group has 0 PokeAPI learnset rows and that every DLC machine (number, item, move) is in its base game's table. Drop the Mega Dimension learnset gap row. Rewrite spec sections 6 and 11, the learnset docs and the `borrowedFrom` docs. Tests: a DLC request returns the base game's records, and a TM record gets the same item through either group.

## Answer

A DLC group names its expanded group in the `expansionOf` field of `version-groups.json`, written from `DLC_BASE`. The client resolves it in `pickGroup`, so `learnsets.get` and `moves.learners` with a DLC group read the base game's rows and report that group in `versionGroup`. `machines.get` keeps the DLC table.

`checkDlcGroups` runs in the learnsets step. It fails the build if a DLC group has PokeAPI learnset rows, or if a DLC machine is missing from its base game's table. The Mega Dimension learnset gap row is gone.

`learnsets.versionGroups` does not list DLC groups, because it lists only groups that hold rows.

Timing: wall 17m, active 16m, user 0s, wait 45s, blocked 0s | implement 10m, audit 2m (1 round), record 3m, handoff 30s | tools 81 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 158k | cost $2.13 sonnet-5-5 + $0.01 haiku-5-5
