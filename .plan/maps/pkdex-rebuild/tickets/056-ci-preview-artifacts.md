---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796228083
assets: []
---


# Upload preview artifacts from ci.yml

## Question

Surfaced by [Implement release and versioning](./038-release-workflow.md). Spec 16.5 says `ci.yml` uploads the packed tarball and data zip as artifacts, which preview a schema change. It does not yet. Implement it, sharing the build recipe with `release.yml`. Do not reopen decisions, and never run `release.yml` or publish.

Done: a CI run uploads both artifacts, and tests and `tsc` stay green.

## Answer

`ci.yml` has a `preview` job that runs on push and pull request and uploads `preview-tarball` and `preview-data`, kept for 14 days. It builds `data/` from the trimmed fixtures (`bun run build:fixtures`), so there is no network, file shapes are real, and learnsets, encounters and sprites are partial. Both workflows pack with `bun run release artifacts`, which replaces `release pack`. The preview passes `--keep-generated`, because fixture data would narrow the client's encounter unions.

Excluded: fetching fresh sources in CI, a source cache between runs, the smoke test in `ci.yml`, a preview version or `next` channel.

The upload itself is checked by the master's batch CI run. Details are in the [decision report](../assets/056-ci-preview-artifacts-report.md).

Timing: wall 4m, active 4m, user 0s, wait 0s, blocked 0s | grill 1m, implement 2m, audit 42s (1 round) | tools 39 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 132k | cost $1.30 sonnet-5-5 + $0.01 haiku-5-5
