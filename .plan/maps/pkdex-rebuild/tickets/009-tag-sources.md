---
type: grilling
blocked_by: [004-domain-model]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:27:01Z
assets: []
---

# Tag sources and set

## Question

Which tags exist, and where does each come from: a source flag (PokeAPI `is_legendary` / `is_mythical`, Showdown move flags like `sound` / `punch`), a curated list, or a heuristic? Should heuristic tags exist at all?

Jirachi and Latias are currently tagged pseudo-legendary, Meganium is tagged mega, and 25 declared item tags never appear.

Evidence: [02-ingestion-secondary.md](../assets/review/02-ingestion-secondary.md), [03-data-accuracy.md](../assets/review/03-data-accuracy.md).

## Answer

Decided in auto mode. The main thread wrote two grilling rounds and a Sonnet grilling subagent answered them. Facts were measured on @pkmn/dex 0.10.11 Gen 9 (0.11.0 checked for Paradox) and PokeAPI GraphQL. The facts, questions and answers are in the [grilling log](../assets/009-tag-sources-grilling.md), the scripts are in [009-tag-sources-scripts/](../assets/009-tag-sources-scripts/), and the reasoning is in the [decision report](../assets/009-tag-sources-report.md).

**Policy: no heuristics.** A tag comes from a source flag or from a checked-in curated table. Nothing is inferred from names, text, stats or substrings.
- A table is keyed by entity ID. Each entry has a reason, the date it was checked and its evidence: an official source (game text, official site) or a measured source field. Bulbapedia can't be cited, since it is dropped as a source.
- A table may name roots that expand along the stored evolution model. That is derivation from settled data, not a heuristic.
- An unknown ID in a table fails the build. An entry the source now covers is reported as stale.
- Which table fed a tag goes in the build report, not on records.
- A tag that no source or table defines exactly is dropped.

**Who carries tags.** Only species have a `tags` field. Formes expose none, and the spec says so, so per-forme tags don't come back.
- Moves and abilities keep their raw @pkmn `flags` (Field inventory), with @pkmn's names and meanings. They get no `tags`. Renamed flag tags caused the `protect` confusion (F-31).
- Item tags belong to Item data scope.

**Species tag vocabulary.** Lowercase kebab, mapped once from the source.

| Tag | Source | Count today |
|---|---|---|
| `legendary` | PokeAPI `is_legendary`. Report-only cross-check against @pkmn `Sub-Legendary` ∪ `Restricted Legendary`. | 71 |
| `mythical` | PokeAPI `is_mythical`. Report-only cross-check against @pkmn `Mythical`. | 23 |
| `baby` | PokeAPI `is_baby` | 19 |
| `ultra-beast` | @pkmn `Ultra Beast`. PokeAPI has no signal, so there is no cross-check, and the validator reports a count other than 11. | 11 |
| `paradox` | @pkmn `Paradox`, plus a 4-entry additions table (Gouging Fire, Raging Bolt, Iron Boulder, Iron Crown, which @pkmn 0.10.11 and 0.11.0 both miss). Report-only cross-check against the PokeAPI English genus "Paradox Pokémon", with Koraidon and Miraidon as a documented exclusion. | 20 |
| `starter` | "Member of a first-partner line": a table of the 27 first-partner root species (Gen 1 to 9), expanded along the evolution model. Partner Pikachu and Eevee are not roots. Each entry cites the game where it is offered as a first partner. 27 roots, 81 chain members measured ([starter-lines.mjs](../assets/009-tag-sources-scripts/starter-lines.mjs)). | 81 |

- The Loyal Three are `legendary`, because both sources say so. Koraidon and Miraidon are `legendary`, not `paradox`.
- The sub/restricted split is not shipped. "Restricted" is a format-legality notion, which is out of scope.
- `starter` depends on the evolution model, so the pipeline computes it after evolution chains.

**Dropped.**
- `pseudo-legendary`: a fan term with no source or in-game meaning. That removes the Jirachi and Latias errors.
- Forme tags (`mega`, `gmax`, `primal`, `origin`, `totem`, `regional`, `cosmetic`, `battle-only`, `other-form`): forme `kind`, `region`, `revertsTo` and appearances already hold them. That removes the Meganium, Yanmega and Mr. Mime-Galar `mega` errors.
- Move tags, including `signature` (no source), and ability tags, including the effect-text regexes.

**Move gimmick.** Moves get `gimmick?: "z" | "max"` from @pkmn `isZ` and `isMax`, in the moves index. G-Max moves are `max`. `gimmick` is the canonical class. `zCrystal` and `gmaxForme` are detail fields, and the validator allows them only with the matching gimmick.

**Validation.**
- Each entity's tag vocabulary is a closed union in the declarations, with a one-line definition and source per value in the spec.
- The build fails on an undeclared tag, and on a declared tag that no record carries unless the pipeline's exceptions file has an entry (entity type `tag`) with a reason. That check catches the dead-item-tags class of bug.
- These invariants are errors: no species is both `legendary` and `mythical`, a `baby` is neither, and no species is both `ultra-beast` and `paradox`. All hold today.

**Index and client.**
- The species index carries `tags`. The moves index carries `flags` and `gimmick`, and the abilities index carries `flags`.
- The formes index gains `region`, so "regional formes" stays filterable (`kind: regional` alone misses Darmanitan-Galar-Zen).
- Filtering formes by a species tag takes two steps: list species by tag, then list formes by `species`. The client docs show this recipe. Species tags are not copied into the formes index.
- Renaming or removing a tag value is a breaking change under the release policy, since tags are filter keys.

**Assumptions for the open tickets.**
- Item data scope applies this policy to item tags (source flag or curated table, no heuristics), and takes the 25 never-produced item tags and the F-07 unawaited load as known bugs.
- Copyrighted content does not affect tags. Tags are short labels, and the Paradox cross-check reads the genus only at build time, without shipping it.

**Excluded.** Heuristic tags, `pseudo-legendary`, `sub-legendary`/`restricted-legendary`, forme tags, move and ability `tags` fields, `signature`, tag provenance on records, and species tags copied onto formes.

Timing: wall 6m, active 6m, user 0s, wait 0s, blocked 0s | grill 4m, audit 1m (2 rounds) | tools 50 (7 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 130k | cost $2.43 opus-5-5 + $0.13 sonnet-5-5 + $0.01 haiku-5-5
