---
type: task
blocked_by: [031-release-docs, 034-fresh-source-manifests, 037-sprite-list-cache, 038-real-build-golden-records, 039-view-type-gaps, 040-release-test-gaps, 045-trim-fixtures, 046-own-spawn-locations, 047-miror-trudly-number, 048-e-reader-card-battles]
assets: []
---

# Test a prerelease on jsDelivr

## Question

Run the release checks on the real pack. **Ask the owner for an OK before publishing anything, the prerelease included.** Then publish the prerelease and fetch files from jsDelivr.

Implements: [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- One old file, one new file and one split part load from jsDelivr.
- The tarball is under 15 MB and the tree under 130 MB.

## Done when

- [ ] The owner approved the publish and the three fetches succeeded. The stable release stays the owner's call.
- [ ] Tests above, type check and `bun run docs:check` pass
