---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796130306
claimed_at: 2026-12-01T13:05:34Z
assets: [../assets/005-full-learnset-fetch.md]
---

# Fetch the full PokeAPI learnset set

## Question

The learnset query stops at PokeAPI's 100,000-row cap (`scripts/utils/pokeapi.ts`, `LEARNSET_SUPPLEMENT_QUERY`). Page it with `order_by: {id: asc}` plus `limit`/`offset`, checked against `_aggregate.count` (see [002 asset](../assets/002-pokeapi-coverage.md); GraphQL allows 100 calls per hour per IP). Fetch all rows (about 666k) into a scratch file outside `data/`, and record:
- row count
- species and forme coverage
- distinct learn methods and version groups
- raw size, and size merged into the current format

The learnset model, sprite model, pipeline and distribution tickets wait on these numbers. Don't change `data/`.

Evidence: [01-ingestion-core.md](../assets/review/01-ingestion-core.md), [03-data-accuracy.md](../assets/review/03-data-accuracy.md) (size analysis).
