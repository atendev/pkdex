---
type: research
blocked_by: []
assets: [../assets/001-bulbapedia-dependency.md]
---

# Bulbapedia dependency audit

## Question

What does pkdex currently take from Bulbapedia (`scripts/utils/bulbapedia.ts`, `scripts/build/supplement.ts`, `scripts/build/evolutions.ts`)? For each piece, can PokeAPI or @pkmn supply it now? Look especially at PokeAPI's `evolved_pokemon_form` / `required_pokemon_form` evolution fields. List anything only Bulbapedia has, and what losing it would cost.

Evidence: [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md), [01-ingestion-core.md](../assets/review/01-ingestion-core.md).

## Answer

Drop Bulbapedia. Nothing pkdex uses from it is Bulbapedia-only.

- Bulbapedia feeds one step, `buildEvolutionSupplement` (`evolutions.ts:135-210`). `supplement.ts` is PokeAPI only. That step sets `requiredForme`, adds regional and gender nodes, and copies English condition text.
- PokeAPI's `pokemonevolution` now has `required_pokemon_form`, `evolved_pokemon_form`, `versiongroup`, `region`, and party, trade and used-move fields, in GraphQL, REST and the source CSV. 25 of the 27 `requiredForme` pairs that differ from the tree parent, and every real regional or gender node in `data/evolutions.json`, match a live PokeAPI row. The misses are pkdex defects (Cascoon, `flab-b`, Pyroar and Unfezant gender nodes) plus one naming difference (`maushold-family-of-four`).
- @pkmn/dex has the same forme-level `prevo` links plus MIT `evoCondition` prose, so it works as a cross-check and as the source for description text.
- Losing Bulbapedia costs freshness only: after a new game, Bulbapedia usually lists evolutions before PokeAPI's CSVs do. No gap exists today, since PokeAPI already has `legends-za` rows.
- Gains: 1,080 fragile requests and `cheerio` leave the build, and CC BY-NC-SA text stops shipping in an MIT package.
- Excluded: live Bulbapedia markup, per-row game accuracy of PokeAPI, and PokeAPI mapping bugs (F-02, F-03) that the new query fixes anyway.
