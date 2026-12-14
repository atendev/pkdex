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

Branch `t3/legends-arceus-effort-rules-1` (from `0b439c2`). Council round 0 (no audit yet). Context limit hit at 150k (second thread). Last SHA: see `git log -1` on the branch (wip commits `2fc5a4b` then the one holding this section).

**Done (uncommitted work is committed in the final wip):**
- `scripts/history/bulbapediaEffort.ts` (both pages registered in `BULBAPEDIA_PAGES` as `effortLevel` and `grit`), `scripts/history/pkhexSource.ts` (`decodeGanbaru`, `PKHEX_GANBARU_FILE`, `PkhexData.ganbaru`), `scripts/schema/effortLevel.ts`, `scripts/build/effortLevels.ts` (cross-checks PKHeX; Grit pages equal; items shipped), step `effort-levels` in `steps.ts`, `layout.ts`, `checks/schema.ts`, `src/{records,dex,entities,options,view}.ts` (`dex.effortLevels`, `EffortLevelRules`), `@crosscheck pkhex` allowed in `scripts/docs/records.ts`.
- Fixtures patched (`bulbapedia.json.gz`, `pkhex.json.gz`), `manifests/source-manifest.json` by hand, docs (`limitations.md` line 238 fixed and new "Effort level rules" section, ADR 0005, NOTICE, LICENSE-DATA, maintaining, schema page via `bun run docs:schema`), `api/pkdex.d.ts` via `bun run api-report`. Typecheck was clean before the docs edits. Worktree needed `bun install --frozen-lockfile` (done).

**Left, in order:**
1. `bun run typecheck`, then `bun test tests` (some tests need updating: schema sample done; check `tests/history/bulbapedia.test.ts` page-list test expects exact page keys, `tests/history/pkhex.test.ts` `allFiles()` needs `PKHEX_GANBARU_FILE` stand-in text and a `decodeGanbaru` test, `tests/gate/pipeline.test.ts` effort-levels client test like the status one, `manifests/schema-fingerprint.json` refresh, see how 122 did it).
2. New tests: `tests/history/bulbapediaEffort.test.ts` (extractors on small wikitext, failures on changed bands/formula), `tests/build/effortLevels.test.ts`-style test of `buildEffortLevels` (PKHeX mismatch, grit mismatch, unknown item), `decodeGanbaru` test.
3. `bun run generate` fails without `data/` (not needed: 122 committed no generated client files). Check `manifests/schema-fingerprint.json` and `build-manifest.json` (stale by design, ticket 130 covers it; mention in report).
4. Audit (council-audit, up to 5 rounds), report `.plan/maps/all-generations/assets/124-arceus-effort-levels-report.md`, `wf-time.py close`, resolution + Decisions line, push, open PR to `wayfinder/all-generations-master`.

Open problems from the council: none (no audit yet).
