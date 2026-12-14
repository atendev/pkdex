---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add the Legends: Arceus effort level rules

## Question

Legends: Arceus uses effort levels, not effort values. Bulbapedia's Effort level and Grit pages give the rules: the starting level comes from the IV (31 gives 3, 26 to 30 gives 2, 20 to 25 gives 1, below 20 gives 0), the Grit items raise it (Grit Dust 0 to 2, Grit Gravel 3 to 5, Grit Pebble 6 to 8, Grit Rock 9), and the multiplier table (0, 2, 3, 4, 7, 8, 9, 14, 15, 16, 25) feeds the stat formula. Decide whether this is a table in `tables/` with a doc page or a schema record, check the formula against PKHeX's Arceus stat code if it is readable, and record it. Also check the docs' present text (`docs/limitations.md`, batch E) against the page and fix any wrong claim.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Handoff

Branch `t3/legends-arceus-effort-rules`. Council round 0 (no audit yet). Context limit hit at 159k.

**Done:** `scripts/history/bulbapediaEffort.ts` (extractors `extractEffortLevel`, `extractGrit`, pages `EFFORT_LEVEL_PAGE` title "Effort level", `GRIT_PAGE` title "Grit"). Tested by hand on the real wikitext (revisions: Effort level 4642510, Grit 4531506): it gives initial `[{31,3},{26,2},{20,1},{0,0}]`, grit bands Dust 0-2, Gravel 3-5, Pebble 6-8, Rock 9-9 (item ids `grit-dust` etc., all shipped items), multiplier `[0,2,3,4,7,8,9,14,15,16,25]`. Wikitext copies are in the scratchpad of the earlier thread (refetch with `createRequester().page(title)`, 5 s apart).

**Design decided (copy ticket 122's wiring, `git diff 1b5e5b3 4fde21a`):**
- Closed set `dex.effortLevels` (id `legends-arceus`), schema `scripts/schema/effortLevel.ts`: `initial[{minIv,level}]`, `grit[{item,minLevel,maxLevel}]`, `multiplier[]` (index = level). Formula NOT a field: documented in a new docs schema page and limitations; guarded by phrase check in the extractor.
- Register both pages in `BULBAPEDIA_PAGES` (ids `effortLevel`, `grit`); build step `scripts/build/effortLevels.ts`: fail if grit pages differ, items not in `itemSnapshots`, or PKHeX differs.
- PKHeX cross-check: add `PKHeX.Core/PKM/Interfaces/IGanbaru.cs` to `pkhexSource.ts` (numbers only: `GanbaruMultiplier` array, `GetBias` thresholds, `TrueMax`=10) as `PkhexData.ganbaru`; formula checked by hand vs `PA8.GetGanbaruStat` (PKHeX at cd20cbed, local clone in `/tmp/claude-1000/-home-aten-projects-pkdex/cce741f2-.../scratchpad/pkhex`). Matches Bulbapedia (ELB = round((sqrt(base)*mult + level)/2.5), added to every stat; hyper training counts as IV 31). Grit item bands have no higher tier: say so.
- Fix `docs/limitations.md` line 238 (wrong: "fixed amount 0 to 25", "IVs do not affect stats", "bands overlap at 20", bands text) and add ADR 0005 update, NOTICE, LICENSE-DATA section, maintaining.md.
- Update fixtures (`bulbapedia.json.gz`, `pkhex.json.gz`), tests, `bun run docs:schema`, `generate`, `api-report`, manifests as 122 did.

**Left:** everything except the extractor. Then audit (up to 5 rounds), report to `assets/124-arceus-effort-levels-report.md`, Timing close, resolution, Decisions line.
