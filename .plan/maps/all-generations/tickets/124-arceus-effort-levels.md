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

Branch `t3/legends-arceus-effort-rules-2` (child of `-1`; the old worktree holds `-1`). Last SHA: `git log -1` on the branch (wip commit holding this section). Council round 1 done; the next dispatch is round 2. Context limit hit at 153k (third thread).

**Done:** all build work, docs, fixtures, changelog, schema fingerprint and tests. `bun run typecheck` clean, `bun test tests` 1571 pass. Fixed this thread: Grit items may be drop materials (`buildEffortLevels` takes a `materials` set from `tables/serebii-names.json` dropItems; the real item set has no grit items). New tests: `tests/history/bulbapediaEffort.test.ts`, `tests/history/effortLevels.test.ts`, `decodeGanbaru` in `tests/history/pkhex.test.ts`, effort client test in `tests/gate/pipeline.test.ts`. Docs formula claim verified by hand against PKHeX `PA8.cs` (GetGanbaruStat, GetStatHp, GetStat) at the pinned commit and the docs now say so.

**Round 1 (two seats, GPT skipped: Copilot credits 18 <= 20; Gemini via delegate, Claude via haiku):**
- claude 6 DISAPPROVE: (1 blocking) PKHeX PA8 formula claim unverified: REBUTTED with evidence, docs reworded (committed). (2 minor) HP/other-stat base formulas have no extractor guard: declined or add note.
- gemini 7 DISAPPROVE: (1 blocking) `src/records.ts` ~1429 `EffortLevelRules` JSDoc says "the stat the usual formula gives": OPEN, state the Arceus base formulas (HP `floor((level/100+1)*base+level)`, others `floor((level/50+1)*base/1.5)` with nature), then rerun `bun run api-report` and `bun run docs:schema`. (2 blocking) `limitations.md` Z-A line said other games have no effort values: FIXED (committed). (3 minor) `@source curated:scripts/schema/effortLevel.ts` on `versionGroups` in `src/records.ts` ~1446 points at the wrong file (`VERSION_GROUPS` lives in `scripts/build/effortLevels.ts`): fix if the doc check accepts it. (4 minor) docs say the extractor holds "the page's wording" of the whole formula but it guards only the ELB fraction and `+ ELB`: reword in `limitations.md` ~250 and ADR 0005 ~233.

**Left, in order:** fix open items 1, 3, 4; rerun typecheck and `bun test tests`; dispatch round 2 (diff file in scratchpad `round1.diff` is stale: regenerate vs `origin/wayfinder/all-generations-master`, source files only; brief in `brief1.txt`, change round and add ledger rows); then report `.plan/maps/all-generations/assets/124-arceus-effort-levels-report.md`, `wf-time.py close`, resolution + Decisions line, delete this section, push, PR to `wayfinder/all-generations-master`. `build-manifest.json` is stale by design (ticket 130). `docs:check` fails here only because `dist/` needs `data/`.

**Files first:** `src/records.ts` (~1425-1450), `docs/limitations.md` (244-253), `docs/adr/0005-raw-game-data-sources.md` (~233), `scripts/build/effortLevels.ts`.
