---
type: task
blocked_by: [8]
claimed_by: wfm-deepening-master-1798100375
---

# Keep fixture golden runs out of the real golden manifests

## Question

Real and fixture golden runs share `.cache/golden/manifests`, so a fixture run after a real one should fail the shrink check. This was read from the code and not reproduced. Reproduce it first. If it happens, give the fixture run its own manifest folder, and add a test.

## Answer

Reproduced: a `--fixtures` run after real manifests failed with 43 shrink errors. `bun run golden --write --fixtures` now keeps its manifests in `.cache/golden/fixture-manifests`, and a real run keeps `.cache/golden/manifests`. A test in `tests/gate/golden-write.test.ts` holds that.

Excluded: a temporary manifest folder (fixture runs would lose the shrink check), and splitting the build output folder. Details: [decision report](../assets/011-golden-manifests-per-run-kind-report.md).

Timing: wall 10m, active 10m, user 0s, wait 0s, blocked 0s | implement 10m | tools 28 (0 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 97k | cost $0.60 sonnet-5-6 + $0.00 haiku-5-5
