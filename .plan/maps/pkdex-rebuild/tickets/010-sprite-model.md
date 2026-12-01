---
type: grilling
blocked_by: [002-pokeapi-coverage, 006-id-scheme]
assets: []
---

# Sprite model

## Question

Which sprite variants are recorded, and how do we know each one exists, so nothing falls back to the default URL? Which host is the source of truth (PokeAPI sprites repo vs Showdown), and are URLs stored or derived from a pattern? Does item sprite data stay, given that `itemMap.ts` is a frozen pokesprite copy?

About 30k of 60k sprite refs are mislabeled duplicates.

Evidence: [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md), [03-data-accuracy.md](../assets/review/03-data-accuracy.md).
