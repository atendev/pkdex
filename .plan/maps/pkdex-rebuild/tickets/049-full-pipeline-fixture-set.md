---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---

# Complete the trimmed source fixture set

## Question

Surfaced by [Implement the validation gate and test suites](./034-validation-gate-and-tests.md). The determinism suite builds only four steps (types, natures, moves, abilities) from `tests/fixtures/sources/`, because the trimmed fixtures cannot satisfy the crosswalk completeness and form-resolution count checks. Extend the fixture set (or a fixture-aware crosswalk) so the full pipeline builds from fixtures, then extend the determinism suite to the whole step graph. Do not reopen decisions. Do not weaken the real gate's checks.

Done: two fixture builds of the full pipeline are byte-identical, the real build's gate is unchanged, and tests and `tsc` stay green.
