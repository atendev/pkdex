---
type: task
blocked_by: [112]
claimed_by:
assets: [../assets/serebii-places-report.md, ../assets/serebii-encounters-report.md]
---

# Add species by place for Scarlet, Violet and the DLC from Serebii

## Question

After ticket 112 found no PokeAPI areas for Paldea, can Serebii's Pokéarth area pages fill a small record of species by place (keyed by location, no area) for Scarlet, Violet, The Teal Mask and The Indigo Disk?

## Answer

Yes. The user approved options P2 and S1 of the ticket 112 report. A new record, `WildPlace`, holds `{ version, forme, location, kind, level? }`. It has no area, method or rate, and a level only for fixed spawns and Tera battles.

- Added: 5,827 rows for 554 formes (4,589 wild, 1,018 fixed, 220 tera). Scarlet 1,610, Violet 1,622, The Teal Mask 870 and 873, The Indigo Disk 426 each.
- Requests: 79 of 80 (robots.txt, three map indexes, 75 area pages). No 403 or 429.
- Left out: places with no PokeAPI location (Great Crater of Paldea, Zero Gate, Research Stations 1 to 4, Blueberry Academy), and PokeAPI Terarium locations with no Serebii page (four plazas, League Club Room).
- Conflicts: 13 formes that the pages list as wild at a place where PKHeX's wild file has no row. PKHeX wins. They are in `exceptions/history-conflicts.json`.
- Coverage: no state changed. Six games get `wildPlaces: true` and a note saying the rows are not encounters. Fixture-build `no-source` count is unchanged (10,085).

Details in [the report](../assets/serebii-places-report.md). The decision is recorded in ADR 0005.
