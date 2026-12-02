---
type: task
blocked_by: []
claimed_by:
assets: []
---

# Index appearance source IDs in formes.bySource

## Question

Surfaced by [Implement the createDex client](./036-client-api.md). `formes.bySource` indexes forme source IDs only, so a PokeAPI or Showdown appearance ID does not resolve. Index appearance source IDs per spec 14 and the ID scheme, and add tests. Do not reopen decisions.

Done: appearance source IDs resolve through `bySource`, the index shape change is recorded, and tests and `tsc` stay green.

## Answer

`formes/index.json` rows of formes that have appearances gain `appearances: [{ id, sourceIds }]`, which only `formes.bySource` reads. It is not a filter field: `Filter` excludes it and the runtime check gives `bad-argument`. `formes.bySource` returns `readonly (FormeId | AppearanceRef)[]` in index order, forme first within a row, with `AppearanceRef = { forme, appearance }`. A default appearance shares its forme's Showdown ID, so that ID returns the forme and the pair. A merge non-primary row still gives `[]`. Spec 14.3 and 14.4, the README, `api/pkdex.d.ts` and tests are updated, and `tsc` and `bun test` are green (559 pass). Report: [051-appearance-source-ids-report.md](../assets/051-appearance-source-ids-report.md).

Timing: wall 3m, active 3m, user 0s, wait 0s, blocked 0s | implement 2m, audit 59s (1 round) | tools 37 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 121k | cost $0.01 haiku-5-5 + $1.23 sonnet-5-5
