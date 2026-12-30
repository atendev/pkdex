---
type: task
blocked_by: []
assets: []
---

# Refetch the cached sprite list before release

## Question

The cached sprite list (6616 files) has no `home` sprites, so one sprite URL test fails against a local `data/` build. Refetch it, rebuild, and confirm that the test passes.

## Done when

- [ ] A full local build has `home` sprites and the whole test run passes.
