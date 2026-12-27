---
type: task
blocked_by: [013-assemble-the-spec, 027-move-history]
claimed_by: wfm-all-generations-master-1796607065
assets: [030-shadow-records-report.md]
---

# Build Shadow moves and the Shadow type

## Question

Ship the 18 Shadow moves and the Shadow type, the `Move` and `PokemonType` unions, `tables/pokeapi-move-targets.json`, the removed drop predicates with the id-over-10000 assertion, the `no-source` markers at the top level of the Shadow records and at `damageTaken.shadow` in Colosseum and XD, the `by-type` exception and the Shadow history facts. Read [spec.md](../spec.md) section 3.1 and 9.2, and Appendix A section F.

## Answer

Shipped. The 18 Shadow moves (PokeAPI ids 10001 to 10018) and the Shadow type build from PokeAPI rows. Fields no source supplies (`num`, `pp`, `flags`, `critRatio`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit`, `ohko`, and the type's `damageTaken`) hold a top-level `no-source` marker. `Move` and `PokemonType` are unions that narrow on `shadow`. `tables/pokeapi-move-targets.json` maps the three targets, each checked as the Gen 3 strict majority. The crosswalk drop rows are gone, and any other move id over 10000 fails the build. In Colosseum and XD, every other present type holds `damageTaken.shadow` as a marker. The by-type check skips the Shadow type, and both mechanics reasons name the per-move class. Five history facts cover the Shadow records. They cite the spec, because Bulbapedia refuses automated fetches.

Excluded: Shadow learnsets, per-game Shadow values and Shadow Pokémon. These are gap rows only.

Council round 1: claude 8, gemini 8, gpt 9, all APPROVE. Three minor problems declined; see [the report](../assets/030-shadow-records-report.md).

Timing: wall 46m, active 36m, user 0s, wait 9m, blocked 0s | setup 38s, implement 29m, audit 11m (1 round), handoff 2m | tools 277 (7 subagent) | limits 0, compactions 0, handoffs 3 | ctx peak 154k | cost $6.01 sonnet-5-5 + $1.26 opus-5-5 + $0.02 haiku-5-5
