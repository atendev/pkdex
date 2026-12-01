---
type: research
blocked_by: []
assets: []
---

# PokeAPI coverage and limits

## Question

What can PokeAPI actually supply for a Gen 9 snapshot, and under what limits? Cover:
- the GraphQL row cap and how to page (offset/limit, `_aggregate`)
- whether REST beats GraphQL for any dataset
- encounter coverage per game (which games have none: SwSh, BDSP, LA, SV, Z-A?)
- every evolution-condition field (time of day, trade species, party species/type, form fields)
- form-level learnsets
- the sprite object layout, and how to tell which variants exist
- how often the data updates, and whether it has a version signal for CI to watch

Evidence: [01-ingestion-core.md](../assets/review/01-ingestion-core.md), [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md).
