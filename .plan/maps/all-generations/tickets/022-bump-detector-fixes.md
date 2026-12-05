---
type: task
blocked_by: [013-assemble-the-spec]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Fix the bump detector for history

## Question

Fix the bump detector blind spots before any history lands: fingerprint every interface reachable from a docs `PAGES` root, expand aliases and literal unions one level, treat a field type that gains `Missing` as retyped and so breaking, diff the API report as a multiset of lines, fold `presence/*.json` into one path pattern with rosters read as `presence` IDs, and prepare `history:keys`. Each fix has a unit test. Add the `api-report` plus `git diff --exit-code api/` step to the docs CI job. Read [spec.md](../spec.md) section 12.4 and 12.5, and [Decide validation and release checks for history](./012-validation-and-release-checks.md).

## Answer

The bump detector blind spots are fixed. The [decision report](../assets/022-bump-detector-fixes-report.md) records each decision and the audit (council APPROVE in round 3).

- The fingerprint covers every interface reachable from a docs `PAGES` root through field types, aliases and `extends`, plus tagged records no page roots.
- Aliases and literal unions expand one level. Primitive aliases render as `Name<string>`. Widening is additive, narrowing is breaking, and a type that gains `Missing` is retyped.
- The API report is diffed as a multiset of lines per file.
- `presence/*.json` already folded into one pattern and rosters already read as `presence` IDs, so only tests were added.
- `history:keys` runs in the gate. The docs CI job runs `api-report` then `git diff --exit-code api/`.

Excluded: expanding `src/generated/` aliases (data drift would read as a schema change), overlay field-key checks (they belong to the overlay schemas) and any bridge from an older fingerprint format (`v0.1.0` holds no manifests).

Timing: wall 34m, active 18m, user 6m, wait 8m, blocked 0s | setup 7m, implement 11m, audit 13m (3 rounds), fix 1m | tools 124 (4 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 160k | cost $4.19 sonnet-5-5 + $0.02 haiku-5-5
