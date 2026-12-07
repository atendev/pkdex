---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/033-view-indexes-report.md]
---

# Make the full data build pass check 22

## Question

The full data build stops on two `presence:22-no-learnset-row` errors: `pichu-spiky-eared` in `diamond-pearl`, and the three Deoxys formes in `emerald`. Commit `8103b87` fails the same way on the same cached data. It is not confirmed on fresh data, because PokeAPI returned 429, and CI runs only the fixture build. Fix the cause or excuse the rows with a cited reason, and confirm with a full build. Found by [Build the per group indexes](./033-view-indexes.md).
