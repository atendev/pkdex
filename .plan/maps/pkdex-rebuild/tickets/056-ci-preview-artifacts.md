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
