---
type: task
blocked_by: [026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md]
---

# Derive strict overlay schemas, toJsonSchemas() and history-facts.json

## Question

Derive the strict overlay schemas from the records, expose them through `toJsonSchemas()`, add `presence` to the output schemas, and write `tests/golden/history-facts.json` with a `buildTypeHistory` unit test. Split out of [Build the history core and type history](./026-history-core.md), which ran out of room after three threads. See its Answer and decision report for what shipped. Read [spec.md](../spec.md) sections 3, 4, 9.1, 10 and 12.
