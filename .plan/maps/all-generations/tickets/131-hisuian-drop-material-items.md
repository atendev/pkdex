---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: [../assets/120-arceus-drop-record-report.md, ../assets/131-hisuian-drop-material-items-report.md]
---

# Add item files for the 26 Hisuian drop materials

## Question

[Add a drop record for Legends: Arceus and fill it from Serebii](./120-arceus-drop-record.md) maps 26 of the drop page's 50 items to curated ids in `dropItems` of `tables/serebii-names.json`, and none has an item file (the crafting materials Hisuian Pokémon drop). Where can an item file come from (PKHeX's item table, Serebii's item pages, Bulbapedia), what does a file at minimum hold, and does `Drop.item` then point at a real item? Decide the smallest fill, build it, and say which of the 26 stay without a file and why.

## Answer

All 26 materials ship as item records, so none stays without a file, and every `Drop.item`, `DropTier.item` and `EffortLevelRules.grit[].item` names an item `items.get` knows. The source is a new curated table, `tables/drop-materials.json` (id, name, category `loot` giving pocket `misc`, `introducedIn` 8, empty `sourceIds`), with names read against PKHeX's item names (names only). PokeAPI, @pkmn and Bulbapedia have nothing for them, and Serebii's item pages would be a new fetch. A record holds no effect text, price or sprite (each of the 26 is on the sprite-gap list). `dropItems` is gone from `tables/serebii-names.json`, the Serebii reader and the drop build, and `buildEffortLevels` takes no `materials` argument. A table row whose id later gains a PokeAPI or @pkmn item fails the build. The fixture build holds 2262 items (was 2236). Not done: presence of the 26 in legends-arceus (items coverage there is not-in-sources), and effect text, price and sprite. Council: two seats, round 1, APPROVE 8 and 8. Report: [131 report](../assets/131-hisuian-drop-material-items-report.md).

Timing: wall 20m, active 19m, user 0s, wait 8s, blocked 0s | setup 8m, implement 44s, audit 2m (1 round), audit-prep 2m, implement-gate 5m | tools 133 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 156k | cost $4.00 sonnet-5-5 + $0.01 haiku-5-5
