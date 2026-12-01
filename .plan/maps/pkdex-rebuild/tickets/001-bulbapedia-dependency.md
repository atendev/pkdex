---
type: research
blocked_by: []
assets: []
---

# Bulbapedia dependency audit

## Question

What does pkdex currently take from Bulbapedia (`scripts/utils/bulbapedia.ts`, `scripts/build/supplement.ts`, `scripts/build/evolutions.ts`)? For each piece, can PokeAPI or @pkmn supply it now? Look especially at PokeAPI's `evolved_pokemon_form` / `required_pokemon_form` evolution fields. List anything only Bulbapedia has, and what losing it would cost.

Evidence: [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md), [01-ingestion-core.md](../assets/review/01-ingestion-core.md).
