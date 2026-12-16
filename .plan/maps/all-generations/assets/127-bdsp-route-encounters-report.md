# Ticket 127: Brilliant Diamond and Shining Pearl encounters from Bulbapedia

Branch `t3/fill-bdsp-route-encounters-3` (from `219f117` of `-2`). Read by the master only.

## Requests to Bulbapedia

- 88 pages, one request each, 5 s apart, one process, client name `pkdex-data-build`, plus robots.txt, in the first two threads.
- 6 stray requests, thread 2: a `bun run build` in a fresh worktree found no cached copy of the Arceus moves, Z-A moves, shadow moves, status condition, effort level and grit pages and requested each, 5 s apart, same client name. No page was requested twice.
- Thread 3 (this one): none. The cache was copied from the previous worktree and the fixture was rebuilt with a fetcher that throws.

## Decisions

| # | Question | Options | Choice | Who |
|---|----------|---------|--------|-----|
| 1 | Which pages? | the route pages by hand; every page using `Template:Catch/entrybdsp` | all 88 from one `list=embeddedin` call, so no page is missed | main thread |
| 2 | What does the Grand Underground add? | ship its rows; ship none | none: its rates read "Varies", so no rate can ship; its 14 biome cave pages are listed and counted | main thread |
| 3 | Source disagreement with PKHeX | conflict entry; drop and report | drop and report (`bdsp:left-out`): PKHeX's range spans every area and slot, so a miss says the row may be wrong, not which source is | main thread |
| 4 | Rows with no PKHeX species or levels | ship as Bulbapedia-only; drop | drop, per the ticket's "where the two agree and PKHeX has the species" | main thread |
| 5 | A game with rows and a wild index | species-and-levels; present; partial with `wildLevels` own | `partial` + `wildLevels: own` for BD and SP, the existing state for games with both (ticket 111) | main thread |
| 6 | Extra rows into the build | new record kind; `extraEncounters` input of `buildEncounters` | `extraEncounters`, merged by the same key as PokeAPI rows; counted in the per-game row count | main thread |
| 7 | Time-of-day rates | one row; one row per time | three differing rates give one row per time with a rate above 0 (`time-morning/day/night`); three equal rates give one row with no condition | main thread |
| 8 | Poké Radar, swarm | skip; condition | `walk` with `radar-on` / `swarm-yes` (both in the vocabulary already) | main thread |
| 9 | Level lists ("22, 24") | skip; lowest to highest | lowest to highest, counted (60 rows) | main thread |
| 10 | Non-whole-percent rates (Great Marsh 3/32) | round; skip | skip, counted | main thread |
| 11 | Pages with no PokeAPI area | invent areas; skip | skip: 30 pages (14 Grand Underground biome caves, Honey Tree, Oreburgh City, Floaroma Town, Snowpoint City, Old Chateau, Lake Verity, Snowpoint Temple, Solaceon Ruins, Oreburgh Mine, Maniac Tunnel and others) | main thread |
| 12 | Page id derivation | own regex; `toId` | `toId` (the repo's lint forbids another; found by `toIdLint`) | main thread |

## Result (fixture build, same extracts and PKHeX files as a real build)

- 2300 encounter rows: Brilliant Diamond 1151, Shining Pearl 1149; 60 had a level list.
- Left out: 998 rows on pages with no area mapping, 88 in a section with no area, 17 form rows, 16 Backlot, 2 egg, 1 gift, 1 trade, 1 row each in BD and SP whose levels PKHeX's file does not hold. No row failed on "no such species".
- `encounter-rate-sum` warns for 3 groups per game, all Mount Coronet B1F (Magikarp 100 + Feebas 50 on the three rods, Feebas being its own tile). It is the page's data, the warning stays. Great Marsh and Lost Tower do not trip it.
- Rate check: none. PKHeX's wild files hold no rate, so every shipped rate is Bulbapedia's alone (`community-compiled`). The level range and species are cross-checked against PKHeX for every row.
- Vocabulary: no new method or condition, so `api/pkdex.d.ts` is unchanged.

## Verification

After merging `wayfinder/all-generations-master` (tickets 137 and 142): typecheck clean, `bun test tests` 1616 pass, 11 skip, 0 fail, `docs:check` passes, `build:fixtures` passes with 0 errors. The earlier `api/pkdex.d.ts` test failure was not environmental, as thread 3 wrote: commit ebaac3d had committed a regenerated `src/generated/encounters.ts` built from a partial data tree, which dropped 30 method and about 1000 condition slugs. The file is restored to the base copy (it is 318 of the 338 first-count deletions); no vocabulary changes, so `api/pkdex.d.ts` is unchanged.

## Minor problems declined

(filled after the audit)
