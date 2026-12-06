---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build presence rosters

## Question

Ship `presence/{vg}.json`, the presence coverage table, `exceptions/presence-unknown.json`, `presenceCoverage` on version groups, `scripts/checks/presence.ts`, the `availability` check, the DLC equality check, old-only entities and their crosswalk rows, the `OUTPUT_SCHEMAS` entry and the unlisted-output test, `presence.<vg>.<kind>` shrink counts and the roster goldens. Add the check that fails when PokeAPI `legends-za` lists a forme or move the `gen9legends` mod marks absent without an exception, with Nihil Light's cited `present` entry ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Add gap rows, which no check matches ([Settle the gap row check](./037-gap-row-check.md)). Read [spec.md](../spec.md) section 6 and 10.2, and Appendix A section B.

## Handoff

Branch `t3/build-presence-rosters-auto-mode`. Context hit the limit at about 134k after exploring. Audit round: 0 (no council yet).

**Done (committed as wip):**
- `tables/presence-coverage.json` (32 groups x formes/moves/abilities/items, cited), schema and `checkCoverageTable`/`coverageStates` in `scripts/presence/coverage.ts`.
- `presenceCoverage` on version groups: `scripts/schema/world.ts`, `src/records.ts`, `buildVersionGroups` 4th arg, steps `presence-coverage-table` and `version-groups` (finding `presence-coverage`), docs page, API report, fingerprint, CHANGELOG, tests `tests/build/presenceCoverage.test.ts`. 733 tests pass, typecheck clean.
- Empty `exceptions/presence-unknown.json`. ExceptionEntry only allows `key, reason, added`, so encode as key `forme:<id>:<vg>:unknown|present` with the citation in `reason`.

**Left, in order:**
1. `scripts/presence/` roster builder: per group, mainline = `loadBase(gen)` (`scripts/history/base.ts`, `held()` drops Future); sub-mods via `PKMN_MODS` (`scripts/history/mods.ts`: Pokedex/FormatsData/Learnsets); Z-A and Mega Dimension via `readZaMod` (`scripts/history/zaMod.ts`); DLC groups copy the base game; Shadow moves from PokeAPI for colosseum/xd; `unknown` = exception entries + outside partial scope; BDSP non-battle items unknown; Champions/abilities sources unverified.
2. `presence/{vg}.json` layout in `scripts/pipeline/layout.ts` (`put`), `presence` step in `scripts/pipeline/steps.ts`, `OUTPUT_SCHEMAS` entry in `scripts/checks/schema.ts` plus the unlisted-output test (every output bound or listed), `presence.<vg>.<kind>` counts in `countExtras`, roster goldens in `tests/golden/`.
3. `scripts/checks/presence.ts`: spec Appendix A section B checks 20-23, 25, 27-32; `availability` equality (21, `Gigantamax` -> `past`); DLC byte-equality (29); Z-A check (PokeAPI `legends-za` forme or move absent in mod fails unless excused, Nihil Light as `present` entry); old-only entities and `crosswalk` rows (28); gap rows 24/34 in `assets/gaps.md` (no check matches them).
4. Do NOT run `generate` unless `data/` was really built. No network in this sandbox, so use fixtures.
5. Council audit, decision report `assets/025-presence-rosters-report.md`, record resolution, `wf-time.py close`, push.

Read first: spec.md sections 6, 10.2, Appendix A B; `scripts/pipeline/steps.ts` history step; `scripts/checks/mechanics.ts` as the pattern.

### Pickup 2 notes (attempt 2 hit 150k while exploring; no code written, audit round 0)

Branch `t3/presence-rosters-pickup` (from `193fbfd`). Start code at once; skip re-exploring.
- Worktrees lack `node_modules`: `ln -s /home/aten/projects/pkdex/node_modules node_modules` (gitignored). Probe scripts must live under `scripts/` to resolve imports; delete them.
- No unlisted-output test exists yet; write one in `tests/gate/` (every `OUTPUT_FILES` key in `OUTPUT_SCHEMAS` or in an explicit unbound list; `presence` bound). `history` is not in `OUTPUT_FILES` or the layout yet. `layout.ts` `buildLayout` uses `put(path,value)`; add `presence/{vg}.json` there (per `versionGroups` id) and `counts`. Grep `countExtras` for the shrink counts.
- Gate pattern: a step's `<name>Findings` output is auto-collected. `ExceptionSet` is shared per build session and the `history` step runs the stale check, so run `presence` before `history`, output `presenceComparisons` (`Comparison` from `history/conflicts.ts`, keys `forme:<id>:presence:<vg>`, `item:<id>:presence:<reference group>`) and append them to `built.comparisons` in the `history` step. Z-A: PokeAPI `legends-za` forme/move vs `readZaMod().formes/moves` is one comparison (a=pokeapi present, b=gen9legends absent), excused by a `presence-unknown` `forme:<id>:legends-za:present` entry (Nihil Light) or a history-conflicts entry (roster keeps absence).
- Mod semantics measured: `Dex.mod(m.id, m.data)` from `@pkmn/dex` gives presence for gen3rs, gen3frlg, gen4pt, gen5bw1, gen6xy, gen7sm, champions and gen8bdsp (isNonstandard `Future`/`Past`/`Custom`/`CAP` = absent, `Unobtainable` = present + unobtainable, null/undefined = present; `LGPE`/`Gmax`/`Legends` follow `availabilityOf`). Let's Go does not work through `Dex.mod`: the mod lists 188 formes in FormatsData (others are cut at runtime), so presence = listed there (`isNonstandard` null on pikachustarter/eeveestarter/meltan/melmetal) and moves = base gen7 minus unlisted (mod Moves holds 18 entries). `legends-arceus` `Dex.mod` throws; read `PKMN_MODS['legends-arceus'].data.FormatsData` directly (922 entries, `Past` absent, else present). Entities not in `@pkmn` for a group generation read via `loadBase(gen)`.
- Roster compares by `sourceIds.showdown`; PokeAPI-only items use `rawItems[].itemgameindices[].generation_id` (generation granularity, compare at `REFERENCE_GROUPS`).
- DLC bases: the-isle-of-armor, the-crown-tundra -> sword-shield; the-teal-mask, the-indigo-disk -> scarlet-violet; mega-dimension -> legends-za (bytes equal, check 29).
- Remaining order unchanged from list above (1 roster builder as pure `scripts/presence/rosters.ts` with fixture tests, 2 layout/steps/schema/counts/goldens, 3 `scripts/checks/presence.ts`, 4 gaps rows, 5 audit/report/close).

