---
type: task
blocked_by: [038-real-build-golden-records, 040-release-test-gaps]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T10:34:00Z
---

# Refetch the cached sprite list before release

## Question

The cached sprite list (6616 files) has no `home` sprites, so one sprite URL test fails against a local `data/` build. Refetch it, rebuild, and confirm that the test passes.

## Done when

- [ ] A full local build has `home` sprites and the whole test run passes.
