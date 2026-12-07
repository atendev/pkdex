---
type: task
blocked_by: [061-mega-dimension-za-learnsets]
claimed_by: wfm-all-generations-master-1796607065
assets: [assets/061-mega-dimension-za-learnsets-report.md]
---

# Serve DLC learnsets from the base game

## Question

Surfaced by [Decide whether Mega Dimension serves the Z-A learnsets](./061-mega-dimension-za-learnsets.md). Ship the DLC-to-group mapping in `version-groups.json`, written from `DLC_BASE`, with a name that follows `CONTEXT.md` and a glossary entry. Resolve it in `src/learnsets.ts` so `learnsets.get` and `moves.learners` with a DLC group read the base game's rows and report that group in `versionGroup`. `machines.get` keeps the DLC table.

Add build checks that every DLC group has 0 PokeAPI learnset rows and that every DLC machine (number, item, move) is in its base game's table. Drop the Mega Dimension learnset gap row. Rewrite spec sections 6 and 11, the learnset docs and the `borrowedFrom` docs. Tests: a DLC request returns the base game's records, and a TM record gets the same item through either group.
