---
type: task
blocked_by: [035-release-checklist]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/040-curated-renames-file-report.md]
---

# Build the curated renames file

## Question

`data/renames.json` ships empty and no 0.1.x ID is mapped, which [Prepare the release checklist](./035-release-checklist.md) now says in the changelog and README. Build the curated file that feeds it with the 0.1.x entity IDs that changed, so the client can follow them. The rules for the file are in [Renames table timing](../../pkdex-rebuild/tickets/025-renames-table-timing.md). Do not run `release.yml` or publish.

## Answer

`curated/renames.json` maps the 0.1.x IDs that went away: 540 evolution chains, 91 formes, 16 moves and 6 abilities. The build flattens it into `data/renames.json`, and the client follows the form, move and ability entries. Chain entries serve readers of the raw files, since the client reaches a chain through a species. Decisions and audit: [report](../assets/040-curated-renames-file-report.md).

- `curated/legacy-ids.json` lists the 0.1.x IDs and stands in for the baseline 0.1.x lacks. This supersedes the rule in [Renames table timing](../../pkdex-rebuild/tickets/025-renames-table-timing.md) that the first release's curated file is empty.
- `release plan` rejects a `from` that is not a 0.1.x ID, a baseline ID or already in the baseline table. The build rejects a target that is not current, a current `from` and a cycle.
- Cosmetic formes map to the base forme, `hidden-power-<type>` to `hidden-power`, and numbered evolution chains to the root species.
- The four split DLC game IDs stay unmapped.
- The client no longer applies the ID pattern before looking up a rename, so the parenthesised 0.1.x ability IDs resolve.
- Nothing was released or published.

Timing: wall 22m, active 18m, user 41s, wait 3m, blocked 0s | implement 6m, audit 10m (2 rounds), fix 4m, gate 34s | tools 137 (7 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 161k | cost $4.57 sonnet-5-5 + $0.02 haiku-5-5
