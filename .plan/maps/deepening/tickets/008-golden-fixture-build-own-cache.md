---
type: task
blocked_by: []
claimed_by: wfm-deepening-master-1798100375
---

# Give the golden fixture build its own cache

## Question

`bun run golden --write --fixtures` uses `.cache/sources`. With a filled cache it reads real extracts instead of the fixtures. With an empty one it leaves fixture values at real keys, and the next real build reads them. Use a temporary cache, as `scripts/build-fixtures.ts` does.

Done when a `--fixtures` run neither reads nor writes `.cache/sources`, and a test holds that.

## Answer

`bun run golden --write --fixtures` now builds against a temporary source cache that is removed afterwards. `withFixtureCache` in `scripts/pipeline/fixtureSources.ts` provides it to both `golden` and `build:fixtures`. `--fixtures` refuses `--cache` with exit 2, so no flag can point the run back at `.cache/sources`. A test in `tests/gate/golden-write.test.ts` puts a file at `.cache/sources` in a temporary root, so any read or write of it fails the run.

Excluded: overriding `--cache` silently, and a separate manifests folder for fixture runs. Details: [decision report](../assets/008-golden-fixture-build-own-cache-report.md).

Timing: wall 8m, active 8m, user 0s, wait 0s, blocked 0s | implement 7m, audit 32s (1 round) | tools 27 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 104k | cost $0.65 sonnet-5-6 + $0.00 haiku-5-5
