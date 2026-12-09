---
type: task
blocked_by: [079-build-view-pokedexes]
claimed_by: wfm-all-generations-master-1796784492
assets: [../assets/079-build-view-pokedexes-report.md, ../assets/082-plain-for-species-order-report.md]
---

# Match the plain forSpecies order to its docs

## Question

The plain `pokedexes.forSpecies` is documented as "index order (`national` first)" in `src/dex.ts`, but the built index is in dex ID order, and 937 species have a `national` row that is not first. Make the order and the docs agree, saying which one changed and why. Found by [Build the view Pokédex calls](./079-build-view-pokedexes.md).

## Answer

The order changed, and the docs now spell it out. The plain `pokedexes.forSpecies` returns `national` first and the other dexes after it in index order (dex ID order).

**Why the order and not the docs:** "`national` first" was already promised, by the TSDoc, the rebuild spec and the view's `forSpecies`. `dex` and a view now list a species' dexes in the same order.

**What it supersedes:** the rebuild map's [Pokédex coverage](../../pkdex-rebuild/tickets/020-pokedex-coverage.md) said "PokeAPI id order". The index was never in that order, so only "`national` first" is kept.

**Excluded:** full PokeAPI ID order, and any change to `indexes/species-pokedexes.json`. The client sorts, and the view's own re-sort is gone. No CHANGELOG line, because v0.1.0 has no `forSpecies`.

Details are in the [decision report](../assets/082-plain-for-species-order-report.md).

Timing: wall 9m, active 9m, user 0s, wait 0s, blocked 0s | implement 6m, audit 3m (1 round) | tools 51 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 128k | cost $1.05 sonnet-5-5 + $0.00 haiku-5-5
