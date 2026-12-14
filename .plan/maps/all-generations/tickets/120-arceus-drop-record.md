---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add a drop record for Legends: Arceus and fill it from Serebii

## Question

The Legends: Arceus game has no held items, so the per-Pokémon drops on Serebii's `legendsarceus/itemscarried.shtml` (about 224 species rows with an item and a chance, an Alpha column, and a 7-tier table of Grit item chances by level) have no place in `HeldItem`. The user decided to add a new value for them, separate from held items. Design the smallest drop record (what a row holds: forme, item, chance, whether Alpha, the level tier of a Grit drop), add it to the schema, the client and the docs, build it from the page as numbers and join keys only, and check it as the other Serebii fills do (the page is `community-compiled`).
