---
type: task
blocked_by: [030-learnsets-and-machines, 031-evolutions, 032-sprites, 033-locations-and-pokedexes, 043-tags, 044-types-natures-and-checks, 045-pokedexes]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T12:40:00Z
assets: []
---

# Implement the validation gate and test suites

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 12.3, 12.7. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Complete the validator: schema, referential integrity, domain invariants from every section, source completeness, golden fixtures, the shrink check with `--allow-shrink` and the acceptance file. Build the five suites (transform unit tests on `tests/fixtures/sources/` with one broken row per error check, validator over output, golden records, determinism test, `toId` lint) and delete the `count >= N` tests and the table DSL.

Done: `bun test` runs the five suites green, the full build passes the gate, and deliberately broken fixture rows each fail their named check. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Run notes (034 child)

Checklist (G = gate code, T = tests):
- [x] G1 `scripts/checks/schema.ts`: parse every output with ENTITY_SCHEMAS; writer serializes parsed output (schema key order). BuildEnv.schemas override so fake-step tests pass `{}`.
- [x] G2 wire `checkIntegrity` (decode learnsets; version groups from `rawGames`).
- [x] G3 source completeness (`rows.length === count`), keep no-rows check.
- [x] G4 golden: extend GOLDEN_ENTITIES to every golden file in tests/golden.
- [x] G5 shrink: `--allow-shrink` (rejected when CI env set), `exceptions/shrink-acceptance.json` key `<entity>:<delta>`; drop the stub note; move `stubValidate` -> `validate` in `scripts/checks/gate.ts`.
- [ ] G6 output check: file hashes vs build manifest (`scripts/checks/output.ts`).
- [ ] T1 delete tests/runner.test.ts, tests/cases/, tests/utils.ts; package.json test script.
- [ ] T2 broken-row tests, one per error check, name the check.
- [ ] T3 validator-over-output test; T4 golden test; T5 determinism (fixture-backed steps + writer); T6 toId lint exists.
- [ ] full build passes gate; `git checkout -- data manifests`; tsc; bun test.

Findings: data/ committed files are legacy; new outputs untracked (never stage). Full build takes ~6s with `--offline` and cache copied.

Decisions/findings so far (go in the report):
- Gate lives in `scripts/checks/gate.ts` (`validate`), schemas in `scripts/checks/schema.ts` (`OUTPUT_SCHEMAS`, `checkSchemas` returns parsed data; build.ts writer serializes parsed). `stubValidate` is gone. `BuildEnv.schemas` override (tests with stand-in steps pass `{}`).
- Full offline build passes the gate; second build byte-identical; shrink check proven by hand (`species:-5` fails, `--allow-shrink` passes). `--allow-shrink` is refused when `CI` env is set (parseArgs takes env).
- Integrity rule "first forme is the default" relaxed to "default forme is listed" (Minior lists minior-meteor first, spec 4.2 only says one default forme takes the species ID; core.ts already used `includes`).
- `tables/forme-triggers.json`: necrozma fusion items `n-lunarizer`/`n-solarizer` did not exist as items; changed to `n-lunarizer-merge`/`n-solarizer-merge` (the crosswalked PokeAPI `--merge` items). Check tests/build/species.test.ts stays green (it is, 449 pass).
- Golden gate set widened to abilities, moves, items (sprites left out, they attach later), evolutions (keyed by chain species[0]), encounters (locations+areas+games). Learnsets and pokedexes goldens are fixture cuts, so unit tests check them, not the gate.
- Shrink acceptance: `exceptions/shrink-acceptance.json`, key `<entity>:<delta>`.
- Deviation to report: determinism test cannot build the full pipeline from trimmed fixtures (crosswalk completeness and EXPECTED_FORM_RESOLUTION need the full source), so plan is fixture-backed steps + writer, and the full build is verified by hand (and CI later). Surface a ticket if wanted: "complete trimmed source fixture set for a full-pipeline fixture build".

## Handoff

Branch t3/validation-gate-and-tests. Gate code (G1-G5) done and committed as wip; `bun test` 449 pass, tsc clean (NODE_OPTIONS=--max-old-space-size=12000). Audit round 0 so far, no council run yet.

Left, in order:
1. G6: `scripts/checks/output.ts` comparing file hashes of an output dir to the build manifest (`BuildManifest.files`, sha256 from writer); a test builds into a tmp dir (runBuild with stand-in steps, `schemas: {}`) and verifies, plus a tampered file fails.
2. T1: delete `tests/runner.test.ts`, `tests/cases/`, `tests/utils.ts` (the DSL, Dex `count >= N`); fix package.json `test` script (it lists dirs; use `bun test tests`) and any import of `@pkdex` left.
3. T2: `tests/gate/` broken-row tests, one per error check (schema, integrity, domain: absent-fields/forme-fixed-gender/core, sources completeness, golden, shrink, mega learn-row, machine join, sprite checks), each asserting the named check. Reuse existing helpers/fixtures (`tests/fixtures/sources/*.json`, existing build tests). Add a `tests/gate/gate.test.ts` for `validate()` mutations, `checkShrink`, `checkSchemas`.
4. T3-T5: validator-over-output test, golden test (the gate set vs tests/golden), determinism test (twice, compare hashes: fixture-backed steps moves/abilities/types/natures plus writer; shuffle row order).
5. Confirm toId lint test already covers suite 5 (tests/ids/toIdLint.test.ts exists).
6. Full build, `git checkout -- data manifests`, `git clean -fdq data`, remove untracked `manifests/build-manifest.json`; tsc; bun test.
7. Council audit single-mode (rounds from 1), decision report to `.plan/maps/pkdex-rebuild/assets/034-validation-gate-and-tests-report.md` (unslop), `wf-time.py close`, commit, push, PR against `wayfinder/pkdex-rebuild-master`, return DONE.

Read first: scripts/checks/gate.ts, scripts/checks/schema.ts, scripts/pipeline/build.ts (validate section), tests/pipeline/build.test.ts.
