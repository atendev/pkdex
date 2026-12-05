---
type: task
blocked_by: [035-release-checklist]
claimed_by:
assets: []
---

# Build the curated renames file

## Question

`data/renames.json` ships empty and no 0.1.x ID is mapped, which [Prepare the release checklist](./035-release-checklist.md) now says in the changelog and README. Build the curated file that feeds it with the 0.1.x entity IDs that changed, so the client can follow them. The rules for the file are in [Renames table timing](../../pkdex-rebuild/tickets/025-renames-table-timing.md). Do not run `release.yml` or publish.
