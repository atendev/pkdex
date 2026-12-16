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

Branch `t3/fill-bdsp-route-encounters`, SHA 9a44605, no code written, no audit round run (round 0). Tag `wfm-all-generations-127-1797405382`.

Done: read the ticket, 119's source helper and the encounter build. Pulling the 88 pages that use `Template:Catch/entrybdsp` (list from one `list=embeddedin` call) into `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-3bba0835-36653ae1a64535a9/3291684f-5652-4a45-9d33-8e45c90f88f9/scratchpad/bp/pages/<title>.json` (API answer, wikitext never committed) with `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-3bba0835-36653ae1a64535a9/3291684f-5652-4a45-9d33-8e45c90f88f9/scratchpad/tools/pull.py`, 5 s apart. It runs detached; check `pgrep -f tools/pull.py` and `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-3bba0835-36653ae1a64535a9/3291684f-5652-4a45-9d33-8e45c90f88f9/scratchpad/pull.log` (ends in DONE). Never start a second reader while it runs. If the dir was cleared, refetch the missing titles from `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-3bba0835-36653ae1a64535a9/3291684f-5652-4a45-9d33-8e45c90f88f9/scratchpad/bp/emb.json`.

Findings:
- Rows: `{{Catch/entrybdsp|dex|Name|BD|SP|method|levels|morning|day|night|type1=..}}` or `all=NN%`. Methods seen: Grass, Cave, Surf, Fish Old/Good/Super, Poké Radar, Swarm, Gift, Trade, Egg. Levels like `4, 6` or `2-3`. A `=====South=====` style heading splits multi-area pages. Gift/Trade/Egg rates are not numbers, so skip them.
- PokeAPI has Sinnoh route areas with DP encounters, no BDSP rows. Plan: attach BDSP rows to those existing areas through a curated page-to-area table (`tables/`), new `extraEncounters` input on `buildEncounters` in `scripts/build/encounters.ts`. Methods walk, surf, old-rod, good-rod, super-rod; conditions swarm-yes, radar-on, time-morning/day/night (all in vocabulary already). Brilliant Diamond and Shining Pearl become `partial` with `wildLevels: 'own'` in `tables/encounter-coverage.json`.
- Cross-check: a row ships only where `formeWildLevels` (PKHeX) has the forme for that version and the row's levels sit inside PKHeX's min and max. Drops follow the `wildPlaces.ts` pattern (warn unless `allows` key, plus a report line). Rate and method have no higher tier; say so.
- Grand Underground biome pages, Honey Tree and houses have no PokeAPI area: no rows, report them and surface a ticket (species by place record).

Left, in order: extractor in `scripts/history/bulbapediaSource.ts` page list (new `bdsp` extract, version 1, prose guard) + test; place table; `bdspEncounters.ts` build + step in `scripts/pipeline/steps.ts`; coverage entries; fixtures (`fixtures:trim`, `typecheck`, `bun test tests`, `docs:check`); ADR 0005 update, `docs/maintaining.md`, `docs/limitations.md`; report at `.plan/maps/all-generations/assets/127-bdsp-route-encounters-report.md`; deslop; council audit; `bun install --frozen-lockfile` already run.

Read first: `scripts/history/bulbapediaSource.ts`, `scripts/history/wildPlaces.ts`, `scripts/history/pkhexWild.ts`, `scripts/build/encounters.ts`, `tables/encounter-coverage.json`, ticket 119 and 111.
