---
type: task
blocked_by: []
assets: [../assets/039-view-type-gaps-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T13:45:46Z
---

# Add contests and farm harvests to the View type

## Question

The `View` type omits `contests` and `farmHarvests`. Add both. [Ship stat formulas and battle constants](./016-stat-battle-rules.md) found it.

## Done when

- [x] `View` names both, and tests, type check and `bun run docs:check` pass

## Answer

`View` now names `farmHarvests` and `contests`, with the dex's own types. The view already answered both for its version group, so only the type changed, along with the generated `api/pkdex.d.ts`. `CHANGELOG.md` was left alone, since neither member has been released.

Tests in `tests/client/view.test.ts` cover a view that has no contests or farm, and one that has them. The type check covers that `View` names both.
