---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: [../assets/120-arceus-drop-record-report.md]
---

# Add item files for the 26 Hisuian drop materials

## Question

[Add a drop record for Legends: Arceus and fill it from Serebii](./120-arceus-drop-record.md) maps 26 of the drop page's 50 items to curated ids in `dropItems` of `tables/serebii-names.json`, and none has an item file (the crafting materials Hisuian Pokémon drop). Where can an item file come from (PKHeX's item table, Serebii's item pages, Bulbapedia), what does a file at minimum hold, and does `Drop.item` then point at a real item? Decide the smallest fill, build it, and say which of the 26 stay without a file and why.

## Handoff

Branch: t3/hisuian-drop-material-items, base SHA 390fe09. Limit reset: 2026-12-14T09:30:00.000Z.

Done: nothing built. Ticket claimed. Skill loaded. Usage notice (87%) arrived before any work, so I stopped.

Left, in order:
1. Read the ticket body and the map's Notes and Decisions (`.plan/maps/all-generations/map.md`).
2. Find how existing item files are laid out and how drop materials are listed. Use cached extracts, PKHeX, Serebii only. No Bulbapedia requests (ticket 123 is the only reader).
3. Add item files for the 26 Hisuian drop materials.
4. Run the council audit, up to five rounds. Round count so far: 0.
5. Write the decision report to `.plan/maps/all-generations/assets/131-hisuian-drop-material-items-report.md`, commit, push without force, record the resolution in this ticket file, run the Timing close, return DONE.

Rules from the master: leave map.md alone, skip CI, no Jev audit, tag wfm-all-generations-131-1797223251.
