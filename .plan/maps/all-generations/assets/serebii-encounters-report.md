# Serebii encounters report: Scarlet and Violet, Teal Mask, Indigo Disk

Checked on 2026-12-10, branch `wayfinder/serebii-encounters` (off `wayfinder/serebii-survey`). Numbers, ids and field names only; no page text is quoted. Phase 1 (the rule change, [ticket 111](../tickets/111-game-holds-both-encounter-kinds.md)) is built. Phase 2 (the data, [ticket 112](../tickets/112-serebii-paldea-encounters.md)) is **stopped before any extract was kept**, for two reasons that the brief says to stop on.

## Access

- `robots.txt` read first: it disallows only `/hidden/ranch/` and `/crossword/`, as before. No terms page. Client name `pkdex-data-build`, at least 3 seconds between requests, pages kept in the session scratchpad outside the repository.
- 6 Serebii requests of the 60 allowed: `robots.txt`, one guessed Paldea path (404), the Paldea index, one Paldea area (South Province Area One), the Kitakami index, one Kitakami area (Apple Hills). No 403 and no 429. The Indigo Disk (Terarium) pages were not fetched. The Kitakami page has the same layout as the Paldea page, so Terarium is expected to be the same, but that is an assumption and not a check.
- Three requests to PokeAPI (`location/paldea-south-province-area-one`, and two `location-area` list calls) to confirm the area finding below. No personal or project detail was sent.

## Why Phase 2 stopped

### 1. No PokeAPI area exists to put a row in

An `Encounter` lives in `LocationArea.encounters`, and areas come only from PokeAPI. All 84 PokeAPI locations of the Paldea region (ids 815 to 867 for the base game, 1057 to 1087 for Kitakami and Blueberry) have `areas: []`, in the committed fixture and live (`location/828` answers with an empty `areas` list; `location-area` has 1,541 entries and none for these places). The brief says to stop where a place has no PokeAPI area and not to invent one.

Serebii's place slugs do join to the PokeAPI **locations**: 45 of 47 Paldea area pages and 16 of 16 Kitakami area pages match a location by letters and digits (the two that do not are the Great Crater of Paldea and the Zero Gate). The Paldea index lists 47 area pages, not the 33 the survey estimated. Kitakami lists 16. Terarium was not counted.

### 2. The page gives species only, not an encounter

The two area pages sampled hold, for the ordinary wild list, one tile per species with a version filter (Scarlet exclusive, Violet exclusive) and nothing else: no level range, no rate, no method, no time, no weather. Species counts on those two pages: 70 and 33. The only levels are on the fixed spawns and the Tera battles: one level per spawn (Kitakami shows two sets, 12 to 19 before the post-game and 56 to 63 after), and no rate. Trainers and items are on the page and are not encounters. `Encounter` needs `method`, `conditions`, `minLevel`, `maxLevel` and `rate`, so no valid row can be built from standard spawns. A fixed spawn has a level but no rate and no method. Filling those would be inventing values.

Cross-check against PKHeX was not run, since no level range was extracted. The PKHeX Paldea file has no static encounters (they are C# tables, not read), so the fixed levels cannot be checked against it either.

## What is built

Phase 1 only: a game may hold both `Encounter` rows and `WildLevel` rows (`encounterCoverage.wildLevels` of `own` or `shared` on a `present` or `partial` game). No game uses it. A fixture build before and after is byte-identical: 12,281 files, `diff -r` empty. Counts: `no-source` 10,085 both; encounter coverage `present` 39, `partial` 2, `species-and-levels` 5, `species-and-levels-shared` 2, `none` 5 both; Encounter rows gained per game: 0.

Nothing was added to `tables/encounter-coverage.json`, `NOTICE`, `LICENSE-DATA`, the source manifest, or the Serebii source: there is no new extract, so no hash to refresh.

## Options, for the user

Place:

- P1. Create one `LocationArea` per PokeAPI location where PokeAPI has none (`<location>-area`, PokeAPI's own name for a one-area place), marked in the type as not from PokeAPI. A rule change: areas are no longer PokeAPI only.
- P2. A new record keyed by location id, with no area (like `WildZone`), so the Serebii place stays a PokeAPI location.
- P3. Wait for PokeAPI to add Paldea areas. Nothing to build until then.

Shape (a source with species only):

- S1. A species-by-place record: `{ version, forme, location, kind }`, with a level only for a fixed spawn and no rate or method. Combine with P2. Honest about what the page says; smaller than `Encounter`.
- S2. Make `method`, `rate` and the levels optional on `Encounter`. Breaks every client that reads them as numbers.
- S3. Missing-value markers inside `Encounter` fields. Same break, plus marker handling everywhere.
- S4. Leave Paldea as `WildLevel` plus the shared-file note, and do nothing.

My lean: P2 with S1, only if the user wants the place at all, since the species list and the levels already exist in `WildLevel`.

## Open

- Whether to pull the 47 plus 16 plus Terarium pages for a species-by-place record (about 75 requests, over the 60 limit, so it needs two runs).
- Terarium (Indigo Disk) was not sampled.
