---
type: research
blocked_by: []
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T00:12:54Z
assets: [../assets/026-cooking-data.md, ../assets/026-cooking-data-report.md]
---

# Cooking data and missing Mega Dimension items

## Question

Which allowed source has the cooking data (Pokéblock, Poffin, Poké Puff, curry, sandwich and donut recipes and effects, key ingredients) and the other Mega Dimension items pkdex lacks, and how big are they compressed? Surfaced by [ticket 022](./022-later-contest-berry-shape.md).

## Done when

- [x] Each kind has a source with licence, shape and size, or a cited reason it cannot be had

## Answer

Every kind has a source. Full findings, with shapes, rows and sizes: [assets/026-cooking-data.md](../assets/026-cooking-data.md).

- Cooking data comes from Bulbapedia (CC BY-NC-SA 2.5, numbers, names and game text only): sandwiches, curry, donut powers and kinds, Poffins, Pokéblocks and Poké Puffs, about 30 kB compressed. PKHeX (GPL, numbers only) could check the donut berry values, once its donut table is approved.
- Poffin and Pokéblock results are calculations. Only their input values and constants are data.
- pkdex lacks 32 Legends: Z-A and Mega Dimension items, about 3 kB compressed, from za-textport (MIT, numbers) and Bulbapedia (names and text).
- Left for the next decision: shapes, the 350 against 360 donut star threshold, whether PKHeX's donut table may be read, and the three rows per plush colour.
