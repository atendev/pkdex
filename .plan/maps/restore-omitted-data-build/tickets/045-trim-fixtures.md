---
type: task
blocked_by: []
assets: [../assets/045-trim-fixtures-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T15:37:33Z
---

# Make `fixtures:trim` keep the committed test sources small

## Question

A whole re-cut with `fixtures:trim` adds about 1 MB to the committed test sources and breaks three tests. Make a re-cut keep them small and passing.

Surfaced by [ticket 038](./038-real-build-golden-records.md); see [its report](../assets/038-real-build-golden-records-report.md).

## Done when

- [x] A whole `fixtures:trim` run leaves the committed test sources about the same size, and tests and the type check pass.

## Answer

`fixtures:trim` now cuts the Bulbapedia catch, place and trainer pages down to the ones the tests read, and keeps the committed `retrieved` dates. Those pages had been emptied by hand, so a re-cut refilled them; the newer dates broke tests that pin them.

A whole run leaves the test sources about 2 KB larger, with tests and the type check passing. It was checked on a cache pieced together from older builds and the committed files, with nothing fetched; see [the report](../assets/045-trim-fixtures-report.md). The re-cut files are not committed.
