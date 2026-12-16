---
type: task
blocked_by: [127]
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T15:48:24Z
assets: [../assets/127-bdsp-route-encounters-report.md]
---

# Map the unmapped BDSP places

## Question

[Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia](./127-bdsp-route-encounters.md) surfaced this. The BDSP fill maps 58 of Bulbapedia's pages. Still unmapped: the 18 Grand Underground biome caves, six dungeon pages PokeAPI splits by floor (Old Chateau, Lake Verity, Snowpoint Temple, Solaceon Ruins, Oreburgh Mine, Maniac Tunnel), three towns, Eterna Condominiums and Oreburgh Mining Museum. Decide the area for each and fill the rows from the pages already cached.

## Handoff

Branch `t3/map-unmapped-bdsp-places`, base `013e689`. No code written yet; all findings are below. Audit round: 0. Tag `wfm-all-generations-147-1797425899`. `bun install --frozen-lockfile` done.

**Requests made (6, `pkdex-data-build`, 5 s pace, via `createRequester`):** Old Chateau (rev 4684656), Lake Verity (4677740), Snowpoint Temple (4663923), Solaceon Ruins (4663867), Oreburgh Mine (4684624), Maniac Tunnel (4663889). Cached extracts hold no `catch/div` labels and no wikitext, so the cache could not answer. The wikitext copies are in the previous thread's scratchpad `.../scratchpad/wt/*.txt` and may be gone; extract rows come from the fixture `tests/fixtures/pipeline/bulbapedia.json.gz` (88 pages).

**Decisions found (all backed by PokeAPI GraphQL `graphql.pokeapi.co/v1beta2` Diamond rows):**
- Old Chateau: method `Building` becomes `walk` (add to `METHODS`); ship in all 9 `old-chateau-*` areas (PokeAPI holds Gastly in every room).
- Lake Verity: ship in both `lake-verity-before/after-galactic-intervention` (Gen IV page splits by event, Gen VIII page does not; PokeAPI holds the same rows in both). Gift rows stay left out.
- Snowpoint Temple: div `1F` -> `snowpoint-temple-1f`; `B1F-B3F` -> b1f, b2f, b3f; `B4F-B5F` -> b4f, b5f.
- Oreburgh Mine: Bulbapedia B1F = PokeAPI `oreburgh-mine-1f`, B2F = `oreburgh-mine-b1f` (levels checked against PokeAPI Diamond and Platinum).
- Maniac Tunnel: "Fewer than 10 Unown" -> `ruin-maniac-cave-0-9-different-unown-caught`; "10-25" -> `ruin-maniac-cave-10-25-...`; "26 or more" -> `maniac-tunnel-26-plus-different-unown-caught`.
- Solaceon Ruins: stays unmapped (room labels "Second big room" etc. do not map to PokeAPI's 18 floor-and-chamber areas; 27 of 28 rows are Unown forms, left out already).
- Towns, Eterna Condominiums, Mining Museum: stay unmapped, every row is a gift, trade or fossil, which the build never ships. Grand Underground 18 caves: stay unmapped (no area; 800+ rows rate "Varies"; ~60 Rare Spawns have rates). Surface a ticket for pkdex-owned areas.

**To build:** (1) table lookup: `div:<id>` key checked before the section key in `scripts/history/bdspEncounters.ts`; (2) `DIVISION` regex in `scripts/history/bdspExtract.ts` must strip nested `{{pcolor|Unown|000}}` templates; (3) bump Maniac Tunnel, Oreburgh Mine, Snowpoint Temple to version 2 and update the version test; (4) add 5 table entries to `tables/bdsp-encounter-areas.json`; (5) patch the three pages' extracts and revisions in the fixture gz (as 146's `a605cff`); (6) tests, `docs/limitations.md` (BDSP section, line ~238), `tables/encounter-coverage.json` wording, `CHANGELOG.md`; (7) restore `src/generated/*` after `build:fixtures`, remove `data/`; (8) deslop, council audit, report `assets/147-map-unmapped-bdsp-places-report.md`.

**Read first:** `scripts/history/bdspEncounters.ts`, `scripts/history/bdspExtract.ts`, `tests/history/bdspEncounters.test.ts`, `.plan/maps/all-generations/assets/146-honey-tree-rows-report.md`.
