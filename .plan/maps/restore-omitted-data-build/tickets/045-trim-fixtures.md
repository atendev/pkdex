---
type: task
blocked_by: []
assets: []
---

# Make `fixtures:trim` keep the committed test sources small

## Question

A whole re-cut with `fixtures:trim` adds about 1 MB to the committed test sources and breaks three tests. Make a re-cut keep them small and passing.

Surfaced by [ticket 038](./038-real-build-golden-records.md); see [its report](../assets/038-real-build-golden-records-report.md).

## Done when

- [ ] A whole `fixtures:trim` run leaves the committed test sources about the same size, and tests and the type check pass.
