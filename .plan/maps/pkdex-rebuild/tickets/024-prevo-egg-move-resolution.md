---
type: grilling
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-02T03:37:29Z
assets: [024-prevo-egg-move-resolution-grilling.md, 024-prevo-egg-move-resolution-report.md]
---

# Prevo egg move resolution

## Question

Who resolves prevo egg moves, and where? [Learnset model](./007-learnset-model.md) says it is "a query-time option over the evolution chain, which the evolution model ticket owns". [Evolution model](./008-evolution-model.md) and [Client API contract](./014-client-api-contract.md) never define it, so `learnsets.get` has no such parameter. See `spec.md` section 14.6, reconciliation item G1.

Candidates: an option on `learnsets.get`, a separate client call, or leaving it to callers through `evolution.evolvesFrom`. Decide one, and say what it needs from the data tree and indexes.

## Answer

**Where.** Resolution is an option on `learnsets.get`: `includePrevoEggMoves: true`. It mirrors `includeEvents` and keeps one default-scope rule. A separate call would duplicate default scope, and leaving it to callers would make each one redo the chain walk and the version-group alignment. The client owns it, using the evolution chain. Grilling log: [024-prevo-egg-move-resolution-grilling.md](../assets/024-prevo-egg-move-resolution-grilling.md).

**What carries down.** Records with method `egg` or `light-ball-egg`, the two breeding methods, held as a client constant beside the closed method enum. Level-up, machine, tutor and other records of a prevo are not the evolved forme's moves.

**The walk.** Every Evolution that ends at the forme, then every Evolution ending at those formes, up to the chain root. Method `versionGroups` and `current` are ignored, because they mean "PokeAPI records this method", not "only valid in". An appearance named on an Evolution doesn't matter, since learnsets are per forme. The walk keeps a visited set and stops at a forme it has seen.

**Version group.** Ancestors are read in the group the result names: the forme's own default-scope pick or the explicit `versionGroup`. An ancestor with no learnset there adds nothing (Azurill in gold-silver). A `null` default adds nothing. Default scope and `learnsets.versionGroups` count only the forme's own owned or borrowed data, so turning the option on never changes which group answers. With an explicit group where the forme has no data, the result holds only the added records.

**Records.** Each added record is `{ move, method, fromPrevo }`, one per (move, method). `fromPrevo` lists every ancestor forme that has that record in the group, nearest stage first, ties by forme ID. A move the forme already has with the same method, owned or borrowed, gets no added record. `fromPrevo?: readonly FormeId[]` is an optional field on the one learn-record type, like `event`. `method` filters added records like any other. Prevo event distributions are never added, even with `includeEvents`, because an event is a gift of that exact forme. `borrowedFrom` stays about borrowing only.

**Data tree and indexes.** Nothing new. The client reads `indexes/forme-species.json`, `indexes/species-chain.json`, the chain file and each ancestor's learnset file through the existing cache. No new index and no build check. PokeAPI evolution rows name only the evolved species, and the from side is that species' one `evolves_from_species_id`, so every Evolution runs from a parent species to a child species and the edges form a tree that cannot loop. Every Evolution also has a current method unless an exceptions entry lists it (spec section 8.4), so the @pkmn `prevo` cross-check covers every edge outside that list. The visited set is only a guard. The fixture-tree behavior tests gain a prevo egg case and an incense-baby case where the evolved forme has egg rows of its own.

**Stored egg moves.** Egg moves are stored exactly as PokeAPI lists them. In Scarlet/Violet that is first stages only. Gen 2 to 8 groups also list egg rows on some evolved species, the incense-baby chains (Marill, Snorlax, Chansey, Mantine, Mr. Mime, Roselia, Sudowoodo, Chimecho): 21 rows in gold-silver up to 119 in ultra-sun-ultra-moon. This corrects "on the first stage only" in [Learnset model](./007-learnset-model.md).

**Glossary.** "Prevo egg move" joins CONTEXT.md. "Inherited" stays unused, because the glossary reserves it as an avoided name for borrowed learnsets.

**Spec.** Sections 7.5, 8.5 and 14.6 now state this, and G1 in section 19.2 is marked resolved.

**Excluded:** a separate egg-move call, leaving the walk to callers, carrying non-breeding methods, filtering edges by method `versionGroups` or `current`, ancestor default scoping, prevo data changing default scope or `versionGroups`, prevo events, a new prevo index, a cycle rule in the validator, build-time flattening, and the option on `moves.learners` in 0.x (it would load a chain file per egg learner, and the reverse lookup is one index file).

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | grill 3m, implement 1m, audit 1m (2 rounds) | tools 45 (6 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 132k | cost $0.02 haiku-5-5 + $2.38 opus-5-5 + $0.10 sonnet-5-5
