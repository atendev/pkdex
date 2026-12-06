---
type: task
blocked_by: [026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md]
---

# Fail the build on stale history-conflicts, presence-unknown and evolution-source-errors entries

## Question

[Build the history core and type history](./026-history-core.md) marks a `history-conflicts` entry as used only when its entity is absent, but no check fails a stale entry yet. Make the build fail when an entry in `history-conflicts.json`, `exceptions/presence-unknown.json` or the evolution source errors no longer applies, with a test for each file. See the 026 decision report for how entries are marked used. Read [spec.md](../spec.md) sections 4 and 12.
