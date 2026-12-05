---
type: task
blocked_by: [013-assemble-the-spec]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/035-release-checklist-report.md]
---

# Prepare the release checklist

## Question

Fix the three open problems from the last map on their own commits: the encounter coverage table omits 11 games, the changelog says `renames.json` maps old IDs but it is empty, and `release.yml` publishes with provenance from a private repo. Do not run `release.yml` or publish. Read [spec.md](../spec.md) section 12.6.

## Answer

All three problems are fixed, each on its own commit. Decisions and evidence are in the [decision report](../assets/035-release-checklist-report.md). Council `APPROVE` in round 1.

- **Coverage table** (`862f3b4`): the 11 games with no encounter rows are curated `none`, and the build now fails on a zero-row version the table does not list.
- **`renames.json` claim** (`e2fdc81`): the changelog and README say the file ships empty and maps no 0.1.x ID. Building the mapping was left out.
- **`release.yml`** (`efa104c`): `npm publish` no longer passes `--provenance`, and the data zip is attested only when the repository is public. While it is private, a release carries neither.

`release.yml` was not run and nothing was published. The new workflow steps and the `release` environment in a private repo are unverified.

Timing: wall 10m, active 9m, user 0s, wait 42s, blocked 0s | setup 53s, implement 4m, audit 4m (1 round) | tools 77 (6 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 149k | cost $2.49 sonnet-5-5 + $0.02 haiku-5-5
