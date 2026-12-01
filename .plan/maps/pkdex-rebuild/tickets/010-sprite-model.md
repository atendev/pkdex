---
type: grilling
blocked_by: [002-pokeapi-coverage, 003-data-licensing, 006-id-scheme]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:57:19Z
assets: []
---

# Sprite model

## Question

Which sprite variants are recorded, and how do we know each one exists, so nothing falls back to the default URL? Which host is the source of truth (PokeAPI sprites repo vs Showdown), and are URLs stored or derived from a pattern? Does item sprite data stay, given that `itemMap.ts` is a frozen pokesprite copy? Licensing settles hosting: hotlink, self-host, or point at PokeAPI's CC0-licensed repo layout? Showdown asks users not to hotlink, and `nationalpokedex/phms` has no license.

About 30k of 60k sprite refs are mislabeled duplicates.

Evidence: [002 asset](../assets/002-pokeapi-coverage.md) (null key means missing, sprite manifest), [003 asset](../assets/003-data-licensing.md), [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md), [03-data-accuracy.md](../assets/review/03-data-accuracy.md).
