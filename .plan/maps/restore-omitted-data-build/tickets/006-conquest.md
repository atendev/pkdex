---
type: task
blocked_by: [002-loading-and-limits, 004-species-item-fields]
assets: [assets/006-conquest-report.md]
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-30T08:56:15Z
---

# Ship Pokémon Conquest data

## Question

`data/conquest/` and `dex.conquest`, outside version groups and history.

Implements: [Which species and item facts get fields](../../restore-omitted-data/tickets/009-species-item-fields.md). Read their Answers. Do not reopen them.

## Tests

- 200 species, 201 warriors, 123 moves, 98 abilities (60 Conquest-only), 38 episodes.
- A Conquest-only ability gets no ordinary ability record.
- No ordinary call reads the folder.

## Done when

- [x] All files in ticket 009's Conquest table ship with schema pages.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Shipped: `data/conquest/` and `dex.conquest`, from PokeAPI's CSV files at commit `acf7a9d3`. Report: [decisions and audit](../assets/006-conquest-report.md).

- 200 species, 201 warriors, 123 moves, 98 abilities (60 Conquest-only), 38 episodes, 63 skills, 17 kingdoms.
- Excluded: the `energy` stat (no values), ordinary records for Conquest-only abilities, and any view or history of Conquest.
