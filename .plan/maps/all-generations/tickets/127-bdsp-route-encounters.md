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

Branch `t3/fill-bdsp-route-encounters-2` (from b0dff8f), tag `wfm-all-generations-127-1797405382`. Audit round 0, no council run yet. Third thread (the last allowed handoff). Thread 2 stopped at the 150k context limit.

**Do not run `bun run build`.** It reads every page of `BULBAPEDIA_PAGES`, and it made 6 requests to Bulbapedia (the Arceus moves, Z-A moves, shadow moves, status condition, effort level and grit pages, 5 s apart, generic client name) because the worktree cache copy held none of them. Report those 6 requests in the decision report. Use `bun run build:fixtures` or tests only. `.cache/sources` here (gitignored) now holds the 88 BDSP extracts and those 6 pages; the 88 raw API answers are in `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-0b190831-12be290b5f2c2f9f/0d0f4fce-4d2a-4297-b12b-937b1ea1ba01/scratchpad/bp/pages/`. `bun install` is done.

Done and committed: `bdspExtract.ts` + `tests/history/bdspExtract.test.ts` (8 pass), pages in `BULBAPEDIA_PAGES`, `tables/bdsp-encounter-areas.json` (58 pages; section to PokeAPI area names; all names exist), `scripts/history/bdspEncounters.ts` (`buildBdspEncounters`, methods Grass/Cave/floor to walk, Surf, Fish to rods, Poké Radar to walk + radar-on, Swarm to walk + swarm-yes, time rates to time-morning/day/night; PKHeX check; findings `bdsp:left-out`, `bdsp:rows`), step `bdsp-encounters` in `scripts/pipeline/steps.ts` feeding `extraEncounters` in `buildEncounters` (new loop in `scripts/build/encounters.ts`). Typecheck passed before the last two edits. Uncommitted at handoff end: see `git status` (coverage entries for BD and SP are now `partial`, `wildLevels: own`, notes cite Bulbapedia and PKHeX).

Left, in order: (1) typecheck; unit test `buildBdspEncounters` (tests/history/bdspEncounters.test.ts, synthetic input) and the `extraEncounters` loop (tests/build); (2) check the new step is registered everywhere a step list or output list is checked (layout, schema, docs:check, countExtras, report findings: grep an existing `*Findings` output); (3) `bun run build:fixtures` / `fixtures:trim` so the bulbapedia fixture holds the 88 extracts, then `bun test tests`, `docs:check`; (4) read the findings counts for the report (rows shipped per game, left-out reasons, rate sums over 100 in Great Marsh and Lost Tower, which could need the `encounter-rate-sum` warning kept); (5) ADR 0005 update, `docs/maintaining.md`, `docs/limitations.md`; (6) report `.plan/maps/all-generations/assets/127-bdsp-route-encounters-report.md` (question, options, choice, who, verdict; the 6 requests; left-out lists); (7) deslop (base `wayfinder/all-generations-master`), council audit up to 5 rounds, DONE steps (close timing, delete this section, push, PR against `wayfinder/all-generations-master`).

Decisions so far: Grand Underground ships nothing (rates "Varies"); forms, gifts, trades, eggs, Honey Tree, fossils, Backlot rows, non-whole-percent rates (Great Marsh 3/32) are left out and counted; pages with no PokeAPI area (Oreburgh City, Floaroma Town, Snowpoint, Old Chateau, Lake Verity, Snowpoint Temple, Solaceon Ruins, Oreburgh Mine, Maniac Tunnel) are left out; a source disagreement with PKHeX drops the row and reports it, no conflict entry.

Read first: `scripts/history/bdspEncounters.ts`, `tables/bdsp-encounter-areas.json`, `scripts/build/encounters.ts`.
