---
type: grilling
blocked_by: [013-distribution-shape]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:11:48Z
assets: []
---

# Release and versioning policy

## Question

How are data and schema versioned and released?
- semver rules for a data change vs a schema change
- a schema version field
- a changelog
- one workflow (rebuild, test, publish, release) instead of bot-pushed tags that never start `publish.yml`
- rebuild triggers (PokeAPI changes, not just @pkmn bumps)
- npm provenance

Evidence: [04-packaging-api.md](../assets/review/04-packaging-api.md), [01-ingestion-core.md](../assets/review/01-ingestion-core.md).
