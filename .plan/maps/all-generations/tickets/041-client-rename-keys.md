---
type: task
blocked_by: [040-curated-renames-file]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/041-client-rename-keys-report.md]
---

# Fix client rename keys

## Question

The client reads rename keys such as `locationAreas`, `versionGroups` and `learnMethods`, but the renames table is keyed `location-areas` and so on, so those renames are never followed. Make the two agree and add a test. Found by [Build the curated renames file](./040-curated-renames-file.md). Do not run `release.yml` or publish.

## Answer

The client now reads `renames.json` under the keys the build writes, the data directory or root file name, so `location-areas`, `version-groups` and `learn-methods` renames are followed. The client changed rather than the build, because the build keys match the file paths, the release ID diff and the curated files. A gate test runs a real pipeline build with one entry per type the client reads and follows each. Excluded: camelCase keys in the table and a changelog entry, since no release shipped the broken lookup. Decisions and audit: [report](../assets/041-client-rename-keys-report.md). Nothing was released or published.

Timing: wall 5m, active 4m, user 0s, wait 45s, blocked 0s | setup 1m, implement 2m, audit 1m (1 round) | tools 43 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 149k | cost $1.30 sonnet-5-5 + $0.01 haiku-5-5
