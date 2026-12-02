---
type: task
blocked_by: []
claimed_by:
assets: []
---

# Record tarball size in the build report

## Question

Surfaced by [Implement the distribution layout and notices](./035-distribution-layout.md). Spec 13.6 wants file count, unpacked size and tarball size in the build report. The build records the first two only. Add the tarball size (`npm pack --dry-run --json` gives `size`) without making the offline build depend on the network, and keep the build byte-identical. If this belongs in the release workflow instead, return STOPPED and say so, since [Release workflow](./038-release-workflow.md) may absorb it.

Done: the build report or the release check records tarball size, and tests and `tsc` stay green.

## Answer

Closed by [Implement release and versioning](./038-release-workflow.md): the pack step prints tarball size, data zip size and file count to the job summary, and release.yml carries the Node matrix, packed smoke test and PKDEX_REQUIRE_DATA=1.
