---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---


# Implement release doc gates 6 to 9

## Question

Surfaced by [Implement release and versioning](./038-release-workflow.md). Doc gates 6 to 9 of spec 15.8 are not in the `release.yml` build job: data-derived regions regenerated twice with no change, the packed README link and 60,000-byte checks, running the README `ts` blocks against the tarball, and the exact tarball entry list. Implement them. Do not reopen decisions, and never run `release.yml` or publish.

Done: all four gates fail the build job when broken, each has a test, and tests, `tsc` and `docs:check` stay green.
