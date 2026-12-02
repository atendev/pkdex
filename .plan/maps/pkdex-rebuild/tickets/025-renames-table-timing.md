---
type: grilling
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-02T03:37:29Z
assets: []
---

# Renames table timing

## Question

When does the renames table exist? [Canonical ID scheme](./006-id-scheme.md) excludes "a frozen renames table before 1.0" and hands Release and versioning "whether 1.0 adds a renames table". [Release and versioning policy](./015-release-and-versioning.md) says `data/renames.json` must exist before the 1.0 run, and that a rename counts as a removal until it has an entry. The two may fit (a curated table at the 1.0 gate against a frozen one now), or not. `spec.md` section 16.2 states the release rule as written. See reconciliation item C2.

Confirm or correct the release rule, and say which Answer changes.
