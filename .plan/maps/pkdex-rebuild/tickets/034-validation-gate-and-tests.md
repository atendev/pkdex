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
