---
type: task
blocked_by: []
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T13:45:46Z
---

# Add contests and farm harvests to the View type

## Question

The `View` type omits `contests` and `farmHarvests`. Add both. [Ship stat formulas and battle constants](./016-stat-battle-rules.md) found it.

## Done when

- [ ] `View` names both, and tests, type check and `bun run docs:check` pass
