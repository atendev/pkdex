---
type: task
blocked_by: [040-curated-renames-file]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Fix client rename keys

## Question

The client reads rename keys such as `locationAreas`, `versionGroups` and `learnMethods`, but the renames table is keyed `location-areas` and so on, so those renames are never followed. Make the two agree and add a test. Found by [Build the curated renames file](./040-curated-renames-file.md). Do not run `release.yml` or publish.
