---
type: task
blocked_by: [30]
---

# Let the look formes borrow their species' learnset

## Question

Vivillon Fancy, Sinistea Antique, Polteageist Antique, Poltchageist Artisan and Sinistcha Masterpiece are formes of their own with no PokeAPI `pokemon` row, so they have no learnset in groups where they are present (only Champions filled two or three of them). They differ from their species in looks alone. Have each borrow its species' default forme's learnset, marked as borrowed. No forme ID changes.

Done when:

- The five formes have their species' learnset in every group the species has one, with `borrowedFrom`.
- No other forme's learnset changes.
- Typecheck, `bun test tests`, `docs:check` and a before and after build confirm it.

## Answer

`baseLearnset` in `tables/forme-kinds.json` marks the five formes. `buildLearnsets` gives each a pointer to its species when it has no rows of its own, so it borrows like any other forme (`borrowedFrom`, `learnsetFrom`). Champions output for them is unchanged. Before and after builds differ in those five learnset files, the `sinistea` and `poltchageist` species files, the move-learner indexes and the manifests. The committed manifests were not refreshed.

Excluded: making Vivillon Fancy an appearance (removes a public forme ID and fixes only one of the five), and Pichu Spiky-eared, whose HeartGold and SoulSilver learnset was not checked against the game. Why Fancy is a forme while the Poke Ball pattern is an appearance has no recorded reason; it stays.
