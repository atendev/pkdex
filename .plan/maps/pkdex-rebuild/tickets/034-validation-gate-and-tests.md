---
type: task
blocked_by: [030-learnsets-and-machines, 031-evolutions, 032-sprites, 033-locations-and-pokedexes, 043-tags, 044-types-natures-and-checks, 045-pokedexes]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T12:40:00Z
assets: [../assets/034-validation-gate-and-tests-report.md]
---

# Implement the validation gate and test suites

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 12.3, 12.7. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Complete the validator: schema, referential integrity, domain invariants from every section, source completeness, golden fixtures, the shrink check with `--allow-shrink` and the acceptance file. Build the five suites (transform unit tests on `tests/fixtures/sources/` with one broken row per error check, validator over output, golden records, determinism test, `toId` lint) and delete the `count >= N` tests and the table DSL.

Done: `bun test` runs the five suites green, the full build passes the gate, and deliberately broken fixture rows each fail their named check. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Answer

The validation gate and the five test suites are in. `validate()` in `scripts/checks/gate.ts` runs schema (the writer saves the parsed output), referential integrity, domain invariants, source completeness (rows equal the aggregate count), golden records and the shrink check with `--allow-shrink` (refused under `CI`) and `exceptions/shrink-acceptance.json` (`<entity>:<delta>`). `scripts/checks/output.ts` compares output files with the build manifest hashes. The full offline build passes the gate, a second build is byte-identical, and all 1,043 files match the manifest. `bun test tests` runs 412 green tests. The `count >= N` tests and the table DSL are deleted. New `tests/gate/` holds the gate, output-hash, golden and determinism suites. The determinism suite builds four real steps from fixtures, not the whole pipeline, because trimmed fixtures cannot satisfy crosswalk completeness. See [the report](../assets/034-validation-gate-and-tests-report.md).

Timing: wall 13m, active 12m, user 54s, wait 0s, blocked 0s | implement 9m, audit 3m (2 rounds) | tools 98 (8 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 137k | cost $3.45 sonnet-5-5 + $0.02 haiku-5-5
