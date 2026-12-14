---
type: task
blocked_by: [119]
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add a status record for frostbite and drowsy

## Question

Legends: Arceus replaced freeze with frostbite and sleep with drowsy, and Legends: Z-A has drowsy. No pkdex field says what a status does. Bulbapedia's Status condition page gives the rules: frostbite deals 1/12 of max HP each turn and halves the damage of special moves, drowsy raises damage taken by 1.33 times and may stop the Pokémon from acting, with weather and cure-by-move rules. Design the smallest record that holds the numbers and the version groups it applies to, add it to the schema, client and docs, and build it from the page. Rules that the schema cannot express (the snow weather chances, the cure-by-move list) are stated in `docs/limitations.md` as rules with no field.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

## Handoff

Branch `t3/frostbite-drowsy-status-record`, wip commit (see `git log -1`). Audit round so far: 0 (no council run yet). Tag `wfm-all-generations-122-1797223251`, context hit 152k.

**Done (uncommitted work now in the wip commit):**
- Design: `status-conditions.json`, closed set `dex.statusConditions` (frostbite, drowsy), each `{id,name,replaces,rules[]}`; a rule has `versionGroups`, optional `residualDamage` (Fraction), `specialDamageDealt`, `damageTaken`, `cooldownMultiplier`, `mayFailToAct`, `immuneTypes`. Frostbite: legends-arceus, 1/12, 0.5 special, ice immune. Drowsy: legends-arceus 1.33 + mayFailToAct; legends-za cooldown x2. Facts verified on the page (revision 4680223, read once 2026-12-14). Z-A drowsy has no damage change; the page says it doubles attack cooldowns.
- Code: `scripts/schema/statusCondition.ts`, `scripts/history/bulbapediaStatus.ts` (extractor, registered in `BULBAPEDIA_PAGES`), `scripts/build/statusConditions.ts`, step `status-conditions` in `steps.ts`, layout, schema index, checks/schema, `src/{records,dex,entities,options,view}.ts`, docs generator (bulbapedia source key), `docs/schema/status-condition.md` (generated), README, `docs/limitations.md` section "Status condition rules with no field", LICENSE-DATA (CC BY-NC-SA 2.5 text added), NOTICE, `api/pkdex.d.ts`, `manifests/schema-fingerprint.json`, fixture `tests/fixtures/pipeline/bulbapedia.json.gz` regenerated, tests (`tests/history/bulbapediaStatus.test.ts`, edits to bulbapedia, schema, layout, pipeline tests). Typecheck clean; `bun test tests/history/bulbapedia` 35 pass.

**Left, in order:**
1. `manifests/source-manifest.json` `bulbapedia`: set `retrieved` "2026-12-14" and `pages.statusCondition = {title:"Status condition",revision:4680223,sha256:"95cfd89b8cdcf3d3771befe2330545e160ea63e2f8fb7fe91a3834fd8790788d"}`; then recompute `sourceManifest.sha256` in `manifests/build-manifest.json` (sha256 of the file text, 2-space JSON plus newline). Also the build-manifest `files` hashes for NOTICE, LICENSE-DATA and `meta.json` entries if a test checks them.
2. Run `bun test tests 2>&1 | tail -30` in the background (takes over 2 minutes) and fix failures: likely golden/build tests, the determinism test, entity counts, `docs:check` (needs `tsc -p tsconfig.build.json` first for snippets), ADR 0005 and `docs/maintaining.md` note (page added, no higher-tier check), ADR 0006 if it lists pages.
3. Council audit (`council-audit`), up to five rounds. Seats judge against the ticket question: smallest record, schema, client, docs, rules with no field in limitations, no `ailments` change, community-compiled with no higher-tier check said in the report.
4. Decision report to `assets/122-status-condition-record-report.md`, `python3 -I ~/.claude/skills/wayfinder-runner/wf-time.py close ...`, record the resolution (delete this section), commit, push without force, return DONE.

**Decisions to put in the report:** closed set plus per-group rules over per-group top-level fields; `Fraction` reuse; `mayFailToAct: true` only; snow chances, cure-by-move lists, Rest turns, Shaymin revert in limitations; no cross-check exists (`@pkmn/sim` gen8legends has neither status), the report says so; view passes the set through like `learnMethods`.
