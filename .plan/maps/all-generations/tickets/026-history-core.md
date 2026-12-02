---
type: task
blocked_by: [013-assemble-the-spec, 022-bump-detector-fixes, 025-presence-rosters, 019-null-rule-and-governor-scopes]
claimed_by:
assets: []
---

# Build the history core and type history

## Question

Ship the first history. Add `@history` and `@mechanic` tags, `history` on records, the pure `applyOverlay` in `src/`, derived overlay schemas, `scripts/checks/history.ts`, per-view hooks, the overlay reference check, key paths, canonical and order checks, `history.<kind>` shrink counts, `golden --write`, `history-facts.json` and the CI history fixture. Ship type `damageTaken` history and the `???` type with Curse's records ready for move history. Move `schemaVersion` to 2 and add the "Breaking (schema)" changelog heading with its test. Read [spec.md](../spec.md) section 3, 4, 9.1, 10 and 12.
