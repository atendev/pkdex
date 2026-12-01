---
type: grilling
blocked_by: [001-bulbapedia-dependency, 005-full-learnset-fetch, 006-id-scheme]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:57:19Z
assets: []
---

# Pipeline architecture and validation gate

## Question

How is the build structured and gated?
- A dependency-ordered phase graph instead of numbered phases. Today tags read evolutions before they're built, and phase 2 duplicates entries on rerun.
- Caching of raw source responses.
- Deterministic output.
- What blocks a write: schema validation, referential integrity, canonical-value fixtures and count checks.

Also, which tests replace the current count-based ones?

Evidence: [01-ingestion-core.md](../assets/review/01-ingestion-core.md), [05-tests-docs.md](../assets/review/05-tests-docs.md).
