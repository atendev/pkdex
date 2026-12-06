---
type: task
blocked_by: [013-assemble-the-spec, 022-bump-detector-fixes, 025-presence-rosters, 019-null-rule-and-governor-scopes, 020-view-missing-fields, 021-unknown-type-presence]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the history core and type history

## Question

Ship the first history and the missing marker. Add the `Missing` type and `isMissing()`, the fixed note sentences, the check that a marker sits only where a type lists `Missing`, `@history` and `@mechanic` tags, `history` on records, the pure `applyOverlay` in `src/`, derived overlay schemas, `scripts/checks/history.ts` with the marker rule and the failure on an `unknown` presence governor, per-view hooks, the overlay reference check, canonical and order checks, `history.<kind>` shrink counts, `golden --write`, `history-facts.json`, the marker bytes in the build report and the CI history fixture. Ship type `damageTaken` history and the `???` type with `lastGeneration`, its top-level chart and Curse's records ready for move history. Move `schemaVersion` to 2 and add the "Breaking (schema)" changelog heading with its test. Read [spec.md](../spec.md) section 3, 4, 9.1, 10 and 12, and [Settle which fields a view may be missing](./020-view-missing-fields.md).

## Resolution

Shipped (three handoffs): `Missing`, `isMissing`, fixed notes, `@history` and `@mechanic` tags, `history` on records, pure `applyOverlay`, the `???` type and top-level chart, type `damageTaken` history, `golden --write`, and `scripts/checks/history.ts` with `history:keys`, `history:tags` (017 table), `history:markers` (per-view hook, places read from the record types), `history:hooks`, `history:canonical`, `history:order`, `history:overlay-reference` and `history:governor`, plus `history.<kind>` shrink counts. The report is [026-history-core-report.md](../assets/026-history-core-report.md).

Split into new tickets blocked by this one, because the master allowed no third handoff:
- Derive strict overlay schemas, `toJsonSchemas()` and `history-facts.json`.
- Add marker bytes to the build report and the CI history fixture.
- Move `schemaVersion` to 2 with the "Breaking (schema)" changelog heading and its test (blocked by the two above).

Timing: wall 27m, active 26m, user 12s, wait 0s, blocked 0s | implement 26m | tools 121 (7 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 149k | cost $4.86 sonnet-5-5
