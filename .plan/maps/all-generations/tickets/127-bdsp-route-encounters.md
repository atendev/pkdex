---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797405382
assets: []
---

# Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia

## Question

The user held the Serebii BDSP route pages (rates and levels, about 75 pages) earlier. Bulbapedia has one page per route (Sinnoh Route 201 and so on) and a Grand Underground page. Read them with the 5 second delay (a full pull is about 90 requests, so plan for 8 minutes of waiting), compare against PKHeX's wild level rows for the two games, and fill `Encounter` rows (method, rate, level range, version) where the two agree and PKHeX has the species. State what the pull covers and what the Grand Underground page adds, and whether a source disagreement means a conflict entry.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.


## Handoff

Branch `t3/fill-bdsp-route-encounters-1` (from 5dc0a1c), tag `wfm-all-generations-127-1797405382`. Audit round 0, no council run yet. Second thread stopped at the 150k context limit.

Done:
- Pull finished: all 88 API answers are in `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-3bba0835-36653ae1a64535a9/3291684f-5652-4a45-9d33-8e45c90f88f9/scratchpad/bp/pages/<title>.json` (never start another reader). Do not refetch.
- `scripts/history/bdspExtract.ts` written: `BDSP_PAGE_TITLES` (88, equal to the embeddedin list), `bdspPageId`, `extractBdsp`, `BDSP_PAGES`. Row = section, dex, form, versions (both/bd/sp), method, min, max, list, rates (3 time rates or 1; [] when not a whole percent), other. It runs clean over all 88 pages and passes `proseProblems`. Check scripts in my scratchpad `.../t3-8077ec0f-56943087ebe71ba0/168c1717-55d5-4062-bb28-97b73e5d02b1/scratchpad/tools/extract.ts`; its output `bp/extracts.json`. Not yet committed in `BULBAPEDIA_PAGES`, no test.

Source facts: Grand Underground pages have no Generation VIII heading, rates "Varies", levels 16-63, so no rows ship. Honey Tree rate is `5.5%`. Great Marsh uses `3/32`. Dex suffix letters (Unown, Shellos East) and `form=` mean a form row: skip and report. Methods to ship: Grass, Cave, Surf, Fish Old/Good/Super, Poké Radar, Swarm; skip Gift, Trade, Egg, Honey, Building. Level cells `22, 24` are lists: ship min..max and report the count.

Left, in order: (1) spread `BDSP_PAGES` into `BULBAPEDIA_PAGES` in `bulbapediaSource.ts` + `tests/history/bdspExtract.test.ts`; (2) seed a worktree-local `.cache/sources` (copy of `/home/aten/projects/pkdex/.cache/sources`, read only) with the 88 extracts by calling `fetchBulbapediaSource` with a `fetchPage` that reads the saved files; (3) `tables/bdsp-encounter-areas.json` (page + section to PokeAPI area ids; sections listed by page in the extract), then `scripts/history/bdspEncounters.ts` build (PKHeX check: forme in `formeWildLevels` for the version, levels inside min..max; drops = findings), new `extraEncounters` input on `buildEncounters`, steps in `scripts/pipeline/steps.ts` (new step; the encounters step takes its output), coverage entries in `tables/encounter-coverage.json` (BD, SP become `partial`, `wildLevels: 'own'`, notes cite Bulbapedia revision); (4) `bun run fixtures:trim`, `typecheck`, `bun test tests`, `docs:check`; (5) ADR 0005, `docs/maintaining.md`, `docs/limitations.md`; (6) report at `.plan/maps/all-generations/assets/127-bdsp-route-encounters-report.md`; (7) deslop, council audit (5 rounds), then the DONE steps.

Read first: `scripts/history/bdspExtract.ts`, `scripts/history/wildPlaces.ts`, `scripts/build/encounters.ts`, `tables/encounter-coverage.json`.
