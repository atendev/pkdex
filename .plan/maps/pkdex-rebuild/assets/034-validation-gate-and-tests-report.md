# Implement the validation gate and test suites: decision report

Ticket: [Implement the validation gate and test suites](../tickets/034-validation-gate-and-tests.md). Two threads built it. Gate: the wayfinder-runner council audit in single mode (Claude seat only). Gemini and GPT seats did not run.

## Result

`validate()` in `scripts/checks/gate.ts` now runs the whole spec 12.3 gate: schema, referential integrity, domain invariants, source completeness, golden records and the shrink check. The writer saves the schema-parsed output, so object keys come out in schema order. `checkOutput` in `scripts/checks/output.ts` compares an output directory with the build manifest. The full offline build passes the gate (1,043 files), a second build is byte-identical, and all 1,043 files match the manifest hashes. `bun test tests` runs 412 tests, all green. `tsc` is clean.

## Decisions

1. **Where the gate lives.** `scripts/checks/gate.ts` holds `validate`, `scripts/checks/schema.ts` holds `OUTPUT_SCHEMAS` and `checkSchemas`. `stubValidate` is gone. `BuildEnv.schemas` lets tests with stand-in steps pass `{}`. Made by the implementer.
2. **Shrink check.** `--allow-shrink` waives it. `exceptions/shrink-acceptance.json` covers one drop, keyed `<entity>:<delta>`. `--allow-shrink` is refused when the `CI` env var is set. Shrink was proven by hand (`species:-5` fails, the flag passes) and by tests. Made by the implementer.
3. **Integrity rule relaxed.** "The first forme is the default" became "the default forme is listed". Minior lists `minior-meteor` first, and spec 4.2 only says one default forme takes the species ID. `core.ts` already used `includes`. Made by the implementer. The audit raised it as minor in round 2 and accepted the rebuttal.
4. **Necrozma fusion items.** `tables/forme-triggers.json` named `n-lunarizer` and `n-solarizer`, which are not items. They are now `n-lunarizer-merge` and `n-solarizer-merge`, the crosswalked PokeAPI items. Made by the implementer.
5. **Golden gate set.** Widened to abilities, moves, items (without sprites, which attach later), evolutions (keyed by chain species `[0]`) and encounters (locations, areas and games). The learnsets and pokedexes golden files are cuts from fixtures, so their unit tests check them and the gate does not. Made by the implementer.
6. **Output hash check.** `checkOutput` fails `output-hash` for a changed file, a file the manifest lists but the output lacks, and a file in the output that the manifest does not list. Made by the implementer.
7. **Legacy tests.** `tests/runner.test.ts`, `tests/cases/` (10 files) and `tests/utils.ts` are deleted, and the `test` script is `bun test tests`. `scripts/testing.ts` still imports the legacy `@pkdex` client and is left to the legacy-client tickets. Made by the implementer. The shell guard held the delete command and the user approved it.
8. **Broken-row tests.** Error checks that already had a broken-input test (absent-fields, forme-fixed-gender, species, formes, types, natures, pokemon-form, tags, evolutions, encounter-forme, learnset machine join, sprite checks, golden) were left in place. New `tests/gate/gate.test.ts` covers outputs, schema, integrity, sources, shrink and exceptions. `encounter-game` went into `tests/transform/encounters.test.ts`. Warn and report checks (`encounter-rate-sum`, `encounter-dropped`, `encounter-location-name`) are not error checks and were not added. Made by the implementer.
9. **Determinism test scope.** A full-pipeline build from trimmed fixtures is not possible: crosswalk completeness and `EXPECTED_FORM_RESOLUTION` need the full source. The suite builds the real types, natures, moves and abilities steps from the committed fixtures through the real writer and schemas, twice, and also once with every source row array reversed. The full build is checked by hand and later by CI. A ticket is surfaced for a complete trimmed fixture set. Made by the implementer. The council raised it as blocking in round 2 for being too narrow. Adding moves and abilities fixed it.
10. **`clean()` shared.** The integrity test dataset moved to `tests/ids/cleanDataset.ts` so the gate tests reuse it. Made by the implementer.

## Audit

Council, single mode, Claude seat only. Three rounds.

- Round 1: DISAPPROVE, 5. Two blocking problems: the diff showed no deleted DSL files and the test counts did not reconcile. Both came from the audit's diff file, which excluded the deleted paths. Rebutted with the deletion list and the 412 run.
- Round 2: DISAPPROVE, 7. One blocking problem: the determinism suite covered only types and natures. Fixed by adding moves and abilities and the row-order test.
- Round 3: APPROVE, 8. Two minor problems.

Gemini and GPT: not run.

Declined or fixed minor problems:

- Round 1, integrity rule narrowed: rebutted with spec 4.2 (decision 3).
- Round 1, row-order test reverses inputs the writer sorts anyway: declined. It still proves output does not depend on source order.
- Round 1, gate tests use in-memory data, not `tests/fixtures/sources`: declined. The checks that read source rows already have fixture-backed tests, and the pipeline suite builds from fixtures.
- Round 1, zod could strip unknown keys: rebutted. The entity schemas are `.strict()`.
- Round 3, loose entity counts: fixed. The test pins `abilities 316, moves 935, natures 25, types 19`.
- Round 3, empty redactions set in the fixture build: declined. It sits inside the disclosed fixture limit (decision 9).

## Surfaced

- Complete trimmed source fixture set for a full-pipeline fixture build, so the determinism and validator suites can run the whole pipeline. Type: task. Blocked by none.
