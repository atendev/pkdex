---
type: grilling
blocked_by: [002-pokeapi-coverage]
claimed_by: wfm-pkdex-rebuild-master-1796130306
claimed_at: 2026-12-01T13:05:34Z
assets: []
---

# Locations scope

## Question

Data currently covers only Gen 1–2 games, because the query filters to them. PokeAPI has encounters for Gen 1 through SwSh (ORAS partial) and none for BDSP, LA, SV, Z-A or later ([002 asset](../assets/002-pokeapi-coverage.md)). Should locations include every game PokeAPI covers and state the gaps explicitly (e.g. no SV/LA data), or should the dataset be dropped or deferred? How does a consumer tell "no data" apart from "not found here"?

Evidence: [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md).
