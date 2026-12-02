---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: [assets/049-full-pipeline-fixture-set-report.md]
---

# Complete the trimmed source fixture set

## Question

Surfaced by [Implement the validation gate and test suites](./034-validation-gate-and-tests.md). The determinism suite builds only four steps (types, natures, moves, abilities) from `tests/fixtures/sources/`, because the trimmed fixtures cannot satisfy the crosswalk completeness and form-resolution count checks. Extend the fixture set (or a fixture-aware crosswalk) so the full pipeline builds from fixtures, then extend the determinism suite to the whole step graph. Do not reopen decisions. Do not weaken the real gate's checks.

Done: two fixture builds of the full pipeline are byte-identical, the real build's gate is unchanged, and tests and `tsc` stay green.

## Answer

The determinism suite builds all 17 steps twice from `tests/fixtures/pipeline/` and compares both manifests and every output file byte for byte. The second build runs offline.

- The fixtures are trimmed copies of the real sources (680K), cut by `bun run fixtures:trim [cacheDir]`. A fake PokeAPI endpoint serves them to the real seeds, steps and gate.
- The crosswalk, the checks and the steps are unchanged. Nothing under `scripts/checks/` changed, and a real offline build still passes with no stale exceptions.
- `BuildEnv` takes an optional `reportDir`. The test builds from the repo root so the steps and the gate share each exceptions file.
- Excluded: a fixture-aware crosswalk, skipping golden checks on fixtures, and a symlinked temp root.

Decisions and audit record: [decision report](../assets/049-full-pipeline-fixture-set-report.md).

Timing: wall 9m, active 8m, user 0s, wait 0s, blocked 0s | implement 6m, audit 1m (2 rounds) | tools 73 (3 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 153k | cost $2.63 sonnet-5-5 + $0.01 haiku-5-5
