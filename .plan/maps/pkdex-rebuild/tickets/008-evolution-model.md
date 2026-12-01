---
type: grilling
blocked_by: [001-bulbapedia-dependency, 002-pokeapi-coverage, 004-domain-model]
assets: []
---

# Evolution model

## Question

What shape does an evolution record take?
- How are conditions encoded, both typed and composable (time of day, held item, location, party, trade partner, move, gender, coins)?
- How are branching and form-specific evolutions represented (Hisuian Sliggoo, Galarian Mr. Mime)?
- Do references use canonical IDs instead of PokeAPI numbers?

Espeon and Umbreon currently come out identical, and Bulbapedia fields leak free text.

Evidence: [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md), [03-data-accuracy.md](../assets/review/03-data-accuracy.md).
