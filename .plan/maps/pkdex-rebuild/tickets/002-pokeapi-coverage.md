---
type: research
blocked_by: []
assets: [../assets/002-pokeapi-coverage.md]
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

## Answer

PokeAPI GraphQL can supply the whole Gen 9 snapshot except encounters for BDSP, Legends: Arceus, Scarlet/Violet (and DLC), Legends: Z-A, Mega Dimension and Champions, which have zero rows. Gen 1 to Sword/Shield (with DLC) have encounters; ORAS is partial.
Every table caps silently at 100,000 rows, so page with `order_by: {id: asc}` plus `limit`/`offset` and check the total against `_aggregate.count`. Learnsets (665,810 rows) need about 14 calls at 50k; encounters need 3.
GraphQL allows 100 calls per hour per IP and restarts daily at 01:00 UTC, which still fits a full snapshot in about 30 calls. Live REST is never better per dataset. The api-data repo clone is the fallback with no limits.
Evolution rows expose every condition, including time of day, trade/party species, party type, region, version group, and required/evolved form. Learnsets are per `pokemon` row, so regional and battle forms have their own. Cosmetic-only forms and Gigantamax do not.
Sprite JSON is the same in REST and GraphQL. A key is null exactly when the file is missing from the sprites manifest (`pokeapi.github.io/sprites/manifest.json.gz`), so no HEAD checks are needed.
CI can watch `GET /api/v2/meta` (`hash`, `deploy_date`). GraphQL has no version signal and lagged REST for about 3 days in November 2026, so also check the api-data GraphQL reload workflow.
Excluded: full learnset fetch (ticket 005), data licensing (003), and Showdown or Bulbapedia sources.
