---
type: task
blocked_by: [127]
claimed_by:
assets: [../assets/127-bdsp-route-encounters-report.md, ../assets/147-map-unmapped-bdsp-places-report.md]
---

# Map the unmapped BDSP places

## Question

[Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia](./127-bdsp-route-encounters.md) surfaced this. The BDSP fill maps 58 of Bulbapedia's pages. Still unmapped: the 18 Grand Underground biome caves, six dungeon pages PokeAPI splits by floor (Old Chateau, Lake Verity, Snowpoint Temple, Solaceon Ruins, Oreburgh Mine, Maniac Tunnel), three towns, Eterna Condominiums and Oreburgh Mining Museum. Decide the area for each and fill the rows from the pages already cached.

## Resolution

Five of the places ship, and the rest stay unmapped by decision. Snowpoint Temple (6 floors) and Oreburgh Mine (2) ship by the page's `catch/div` floor label, Maniac Tunnel (3 areas) by its Unown-count label, Old Chateau in all nine rooms (`Building` becomes `walk`) and Lake Verity in both Galactic-event areas: 158 rows (79 per game). Oreburgh Mine's page floors sit one below PokeAPI's (page B1F is `oreburgh-mine-1f`). Solaceon Ruins (room labels do not match PokeAPI's 18 areas), the three towns, Eterna Condominiums, the Oreburgh Mining Museum (all gifts, trades or fossils) and the 18 Grand Underground caves (no area, rates "Varies") stay unmapped.

- The table gains a `div:<id>` key, checked before the section key. The extractor strips `{{pcolor|..}}` from a label; Maniac Tunnel, Oreburgh Mine and Snowpoint Temple go to extract version 2 and the fixture is patched. The six pages were requested a second time by the first thread (revisions 4684656, 4677740, 4663923, 4663867, 4684624, 4663889).
- Docs: `docs/limitations.md`, `tables/encounter-coverage.json`, ADR 0005, `CHANGELOG.md`.
- Audit: council two-seat (gpt skipped for quota), round 1 APPROVE, claude 8, gemini 8. Report: [147-map-unmapped-bdsp-places-report.md](../assets/147-map-unmapped-bdsp-places-report.md).
- Surfaced: pkdex-owned areas for the 18 Grand Underground biome caves (grilling), blocked by nothing.

Timing: wall 1h10m, active 18m, user 51m, wait 45s, blocked 0s | implement 1h00m, audit 5m (1 round), gate 3m | tools 106 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $3.79 sonnet-5-5 + $0.01 haiku-5-5
