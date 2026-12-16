# Ticket 147: Map the unmapped BDSP places

Branch `t3/147-map-unmapped-bdsp-places` (from `4b7dc5c` of `t3/map-unmapped-bdsp-places`, base `013e689`). Read by the master only.

## Requests to Bulbapedia

6 requests, all by the first thread (client `pkdex-data-build`, 5 s pace, via `createRequester`), one page each: Old Chateau (rev 4684656), Lake Verity (4677740), Snowpoint Temple (4663923), Solaceon Ruins (4663867), Oreburgh Mine (4684624), Maniac Tunnel (4663889). Each was the second request for that page (ticket 127 read them first). This thread made none. The cached extracts hold no `catch/div` labels and no wikitext, so the cache could not answer. Because three pages go to extractor version 2, a build with an empty cache requests those three again (the cache key holds the version).

## Decisions

| # | Question | Options | Choice | Who | Audit |
|---|----------|---------|--------|-----|-------|
| 1 | Old Chateau: method and areas | `Building` as a new method; `walk`; leave out. One room; all nine rooms | `walk` (a new `METHODS` entry), all 9 `old-chateau-*` areas: PokeAPI holds Gastly in every room of Diamond | main thread, from PokeAPI GraphQL | approved |
| 2 | Lake Verity: before or after the Galactic event | one area; both | both: the Gen VIII page does not split by event and PokeAPI holds the same rows in both. Gift rows stay out | main thread | approved |
| 3 | Snowpoint Temple floors | table by section; by `catch/div` | by label: `1F` to 1f, `B1F-B3F` to b1f..b3f, `B4F-B5F` to b4f, b5f | main thread | approved |
| 4 | Oreburgh Mine floor names | page names; PokeAPI names | page B1F is `oreburgh-mine-1f`, page B2F is `oreburgh-mine-b1f` (levels checked against PokeAPI Diamond and Platinum) | main thread | approved |
| 5 | Maniac Tunnel areas | one area; by Unown count | by count: fewer than 10 to `ruin-maniac-cave-0-9-...`, 10-25 to `ruin-maniac-cave-10-25-...`, 26 or more to `maniac-tunnel-26-plus-...` | main thread | approved |
| 6 | Solaceon Ruins | map; leave unmapped | unmapped: its room labels ("Second big room") do not match PokeAPI's 18 floor and chamber areas, and 27 of 28 rows are Unown forms, already left out | main thread | approved |
| 7 | Three towns, Eterna Condominiums, Mining Museum | map; leave unmapped | unmapped: every row is a gift, trade or fossil, which the build never ships | main thread | approved |
| 8 | 18 Grand Underground biome caves | map to an area; leave unmapped | unmapped: PokeAPI has no area for them; 800+ rows rate "Varies", about 60 Rare Spawn rows have a rate. Ticket surfaced for pkdex-owned areas | main thread | approved |
| 9 | How the table joins a `catch/div` label | new column; `div:<id>` key checked before the section key | `div:<id>` key with fallback to the section, so no other page changes | main thread | approved |
| 10 | Maniac Tunnel labels hold `{{pcolor|Unown|000}}` | strip in the extractor; hand-edit the fixture | strip `pcolor` (keep its first argument) before the label regex; test added | main thread | approved |
| 11 | Re-extract the three pages | bump version; leave | version 2 for Maniac Tunnel, Oreburgh Mine and Snowpoint Temple; fixture extracts and hashes patched from the saved wikitext (rows unchanged, `div` added; revisions unchanged), as 146 did | main thread | approved |
| 12 | `docs/limitations.md` generated region and `tables/encounter-coverage.json` wording | leave; update | updated both; the first full test run failed `tests/docs/regions.test.ts` until `bun run docs:regions` refilled the region | main thread | approved |
| 13 | Claude seat minor 1: the handoff's "(7)" step has no text | fix; decline | declined: the `## Handoff` section is deleted in the resolution commit | claude seat | declined |
| 14 | Claude seat minor 2: "surface a ticket" has no ticket in the diff | fix; surface | surfaced in the report; the master adds it | claude seat | surfaced |
| 15 | Gemini seat minor: the brief said "11 areas", the table maps 22 | fix; decline | declined: a count in my audit brief, not in the work (22 areas, 158 rows) | gemini seat | declined |

## Result

- 158 BDSP rows (79 per game): Lake Verity 60, Snowpoint Temple 56, Old Chateau 18, Oreburgh Mine 12, Maniac Tunnel 12 (areas: 2, 6, 9, 2, 3). The fixture build ships 3160 BDSP rows in all (bd 1581, sp 1579), so 3002 before.
- `bun test tests`: 1648 pass, 12 skip, 0 fail. `tsc --noEmit` clean. `docs:check` fails only on "dist/index.d.ts is missing" (needs `tsc -p tsconfig.build.json` first), unrelated. `build:fixtures` leftovers removed (`data/`, `.cache/preview`); `src/generated/*` and `api/pkdex.d.ts` had no change (no new method or condition slug).
- Council: round 1, claude APPROVE 8, gemini APPROVE 8; gpt skipped (Copilot credits 18). Minor problems declined: 2.
- Repo rule used: the master's brief (no commit question, no CI). Jev audit skipped by the master's instruction.

## Surfaced

- Pkdex-owned areas for the 18 Grand Underground biome caves (grilling): PokeAPI has no area for them, so no row can ship until pkdex defines areas. Decide whether to add them, and what to do with the 800+ rows that rate "Varies" (about 60 Rare Spawn rows have a rate).
