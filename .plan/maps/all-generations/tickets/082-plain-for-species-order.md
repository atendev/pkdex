---
type: task
blocked_by: [079-build-view-pokedexes]
claimed_by:
assets: [../assets/079-build-view-pokedexes-report.md]
---

# Match the plain forSpecies order to its docs

## Question

The plain `pokedexes.forSpecies` is documented as "index order (`national` first)" in `src/dex.ts`, but the built index is in dex ID order, and 937 species have a `national` row that is not first. Make the order and the docs agree, saying which one changed and why. Found by [Build the view Pokédex calls](./079-build-view-pokedexes.md).
