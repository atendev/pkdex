---
type: task
blocked_by: [013-assemble-the-spec]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Fix the bump detector for history

## Question

Fix the bump detector blind spots before any history lands: fingerprint every interface reachable from a docs `PAGES` root, expand aliases and literal unions one level, treat a field type that gains `Missing` as retyped and so breaking, diff the API report as a multiset of lines, fold `presence/*.json` into one path pattern with rosters read as `presence` IDs, and prepare `history:keys`. Each fix has a unit test. Add the `api-report` plus `git diff --exit-code api/` step to the docs CI job. Read [spec.md](../spec.md) section 12.4 and 12.5, and [Decide validation and release checks for history](./012-validation-and-release-checks.md).
