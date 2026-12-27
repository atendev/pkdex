---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/147-map-unmapped-bdsp-places-report.md, ../assets/156-grand-underground-areas-report.md, ../assets/156-underground-probe.py]
---

# Decide pkdex-owned areas for the 18 Grand Underground biome caves

## Question

[Map the unmapped BDSP places](./147-map-unmapped-bdsp-places.md) left the 18 Grand Underground biome caves unmapped, because PokeAPI has no area for them and most rates read "Varies". Decide whether pkdex adds its own location areas for them, how their rates are recorded, and what ships.

## Answer

pkdex adds no location or area of its own. The 18 caves ship as `WildZone` rows, the record the user chose in [Add a wild zone record for Legends: Z-A and Legends: Arceus](./108-wild-zone-record.md), with no rate and no level. The build is a follow-up task.

- **Why no areas:** an area holds an encounter table and `Encounter` requires a rate. No cave has one: 798 of 806 visible rows read "Varies", the other 8 read an unexplained 5%, and the 92 rare rows' percents sum to 100 per game and cave, so they are shares of a rare spawn.
- **Row:** `{ version, forme, kind: 'grand-underground', zone }`, with the cave slug as `zone` (`spacious-cave`). Visible and rare spawns merge into one row per game, forme and cave. Expected count: 1,482 rows (Brilliant Diamond 738, Shining Pearl 744) for 203 formes, from the extracts the build already has. No client code changes: `wildZones` is already returned for both games, empty today.
- **Extends ticket 108:** the user approved `WildZone` with two kinds for two games. This adds a third kind and a second source (Bulbapedia) and changes none of the existing rows. No ticket forbids a new kind, and the user can veto it before the build.
- **Shellos and Gastrodon** ship on their one forme. The page does not say which sea.
- **Rates and levels** are gaps: a row in [gaps.md](../assets/gaps.md), the limitations and the coverage notes. The page and PKHeX differ on the lowest level of 42 and 44 species.
- **Checks (errors):** the 18 pages by name; every species resolves to a forme on the roster; and each game's species set equals the set in PKHeX's `encounter_bd_underground` or `encounter_sp_underground`, both ways, by national number. They are equal today (182 and 183). ADR 0005 is amended to read those two files for species only, never levels or tables. Which cave a species is in rests on Bulbapedia alone.
- **Excluded:** pkdex-owned areas, an optional `Encounter.rate`, `WildPlace` (needs a PokeAPI location), a new record, a `rare` flag, and the overworld files as the check (they lack 35 and 38 of the species).
- Audit: council two-seat (gpt skipped for quota), round 2 APPROVE, claude 8, gemini 9.
- Report: [156-grand-underground-areas-report.md](../assets/156-grand-underground-areas-report.md).
- Surfaced: Ship the Grand Underground caves as wild zone rows (task), blocked by this ticket. It covers the `WildZone` kind and its docs, the PKHeX reader and its cache key, the checks and tests, taking the 898 rows out of the `bdsp:left-out` count, ADR 0005, `docs/limitations.md` (including that a forme can have zones and an empty `wildLevels`), `tables/encounter-coverage.json`, the generated schema docs, API report and schema fingerprint, and `CHANGELOG.md`.

Timing: wall 7m, active 7m, user 0s, wait 50s, blocked 0s | setup 1m, grill 2m, audit 1m (2 rounds), fix 2m | tools 57 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 190k | cost $2.69 opus-5-6 + $0.12 sonnet-5-5 + $0.01 haiku-5-5
