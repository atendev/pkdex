---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---

# Index appearance source IDs in formes.bySource

## Question

Surfaced by [Implement the createDex client](./036-client-api.md). `formes.bySource` indexes forme source IDs only, so a PokeAPI or Showdown appearance ID does not resolve. Index appearance source IDs per spec 14 and the ID scheme, and add tests. Do not reopen decisions.

Done: appearance source IDs resolve through `bySource`, the index shape change is recorded, and tests and `tsc` stay green.
