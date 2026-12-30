---
type: task
blocked_by: [008-learn-methods, 017-one-time-pokemon]
assets: [018-wild-places-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship Paldea, Hisui and Z-A spawns and the Pokéwalker

## Question

Wider `WildPlace` and `WildZone` rows, the seven new locations, the Pokéwalker courses and the Grand Underground level table (`dex.locations.undergroundLevels`).

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md), [How extra learnset sources ship](../../restore-omitted-data/tickets/011-learnset-shape.md). Read their Answers. Do not reopen them.

## Tests

- The build fails if PokeAPI adds one of the seven places.
- Existing Serebii rows keep their values.
- Pokéwalker rows carry unlock Watts and moves.
- Pokéwalker slots and learn rows come from the same read, and a test checks that they agree.
- The Grand Underground has `unlock` and the rare rows' `rareShare`.

## Done when

- [x] Every spawn family in ticket 012 ships, with page coverage reported per game.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

`WildPlace` and `WildZone` rows carry levels, times, weather, terrain and weights for Paldea, Kitakami, the Terarium, Hisui and the Z-A wild zones, from Bulbapedia and PKHeX beside Serebii's rows. The 27 Pokéwalker courses ship as zone rows with level, gender, moves and `unlock`, and the Grand Underground has `unlock`, `rare`, `rareShare` and `dex.locations.undergroundLevels()`. The seven locations are pkdex's own, and the build fails if PokeAPI adds one.

Coverage: 51 of 51 pages for Paldea and its DLC, 82 of 83 for Hisui, and all 20 Z-A wild zone pages. Choices, page coverage and doubts: [report](../assets/018-wild-places-report.md) (decided in auto mode). Gaps are listed in `docs/limitations.md`; three Paldea and Hisui places are left out because PokeAPI has no location for them. `manifests/` still need a fresh-source build.
