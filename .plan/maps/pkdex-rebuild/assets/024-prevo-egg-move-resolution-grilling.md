# Prevo egg move resolution: grilling log

Auto-mode grilling, 2026-12-02. The main thread wrote each question with options and a recommendation, and a sonnet grilling subagent decided. It accepted every recommendation.

## Source fact

PokeAPI GraphQL (`https://graphql.pokeapi.co/v1beta2`, queried 2026-12-02): egg rows on a species that has an `evolves_from_species_id`, against all egg rows, per version group with any egg rows.

| Version group | Egg rows on evolved species | All egg rows |
|---|---|---|
| gold-silver | 21 | 478 |
| crystal | 20 | 480 |
| ruby-sapphire, emerald, firered-leafgreen | 40 each | 979 each |
| diamond-pearl, platinum | 65 each | 1,729 each |
| heartgold-soulsilver | 69 | 1,864 |
| black-white, black-2-white-2 | 82 each | 2,801 each |
| x-y | 88 | 3,225 |
| omega-ruby-alpha-sapphire | 88 | 3,250 |
| sun-moon | 113 | 3,544 |
| ultra-sun-ultra-moon | 119 | 3,675 |
| sword-shield | 45 | 1,459 |
| brilliant-diamond-shining-pearl | 82 | 1,993 |
| scarlet-violet | 0 | 1,633 |

Every other group has no egg rows. The evolved species with egg rows are the incense-baby chains: Marill, Snorlax, Chansey, Mantine, Mr. Mime (and Mr. Mime-Galar in sword-shield), Roselia, Sudowoodo and Chimecho, plus PokeAPI's `pikachu-kalos-cap` and `pikachu-sinnoh-cap` in ultra-sun-ultra-moon. Where the prevo did not exist yet in a game (Azurill in gold-silver), the prevo has no rows there. "Egg moves on the first stage only" is true of Scarlet/Violet alone.

Query (aggregate per version group):

```graphql
{ versiongroup(order_by: {order: asc}) { name
  evo: pokemonmoves_aggregate(where: {movelearnmethod: {name: {_eq: "egg"}},
    pokemon: {pokemonspecy: {evolves_from_species_id: {_is_null: false}}}}) { aggregate { count } }
  all: pokemonmoves_aggregate(where: {movelearnmethod: {name: {_eq: "egg"}}}) { aggregate { count } } } }
```

## Round 1

| # | Question | Options | Decision |
|---|---|---|---|
| Q1 | Where does resolution live? | (a) option on `learnsets.get`; (b) separate `learnsets.eggMoves`; (c) callers walk `evolution.evolvesFrom` | (a). It mirrors `includeEvents` and keeps one default-scope rule. (c) makes every caller redo the walk and the version-group alignment; (b) duplicates default scope. |
| Q2 | Which methods carry down? | (a) `egg`; (b) `egg` and `light-ball-egg`; (c) every method | (b), as a client constant beside the closed method enum. Both are fixed at hatch and stay through evolution. |
| Q3 | Which evolutions does the walk follow? | (a) every Evolution ending at the forme, to the root, ignoring method `versionGroups` and `current`; (b) only Evolutions with a method in the group; (c) only current methods | (a). Method `versionGroups` means "PokeAPI records it", not "only valid in". Version scoping happens on the learn records, and a prevo absent from a game has no rows there. |
| Q4 | Record shape and duplicates | (a) `{ move, method, fromPrevo: FormeId[] }`, one per (move, method), own or borrowed record wins; (b) separate `prevoEggMoves` array; (c) one record per (ancestor, move) | (a). `fromPrevo` lists every ancestor with the record in that group, nearest stage first, ties by forme ID. |
| Q5 | Which group do ancestors' records come from? | (a) the group the result names; (b) each ancestor's own default | (a). A `null` default adds nothing. |
| Q6 | What does the data tree need? | (a) nothing new; (b) `indexes/forme-prevos.json`; (c) build-time flattened copy | (a). The client reads `indexes/forme-species.json`, `indexes/species-chain.json`, the chain file and the ancestors' learnset files. Behavior tests get a prevo egg case and an incense-chain case with own egg rows. |
| Q7 | Does `moves.learners` get the option? | (a) no, excluded in 0.x; (b) client expands through chains; (c) precomputed in `move-learners` | (a). (b) loads a chain file per egg learner, which breaks the one-index-file reverse lookup; (c) is build-time flattening. |
| Q8 | Interaction with `method` and `includeEvents` | (a) `method` filters added records, prevo events never added; (b) option ignores `method`; (c) `includeEvents` adds prevo events | (a). An event is a gift of that exact forme. |
| Q9 | Correct the "first stage only" wording? | (a) restate as "as PokeAPI lists them" and supersede the Learnset model line; (b) leave it | (a). |
| Q10 | Names | (a) `includePrevoEggMoves`, `fromPrevo`, glossary "Prevo egg move"; (b) `includeInheritedEggMoves`; (c) `eggMovesFromPrevos` | (a). "Inherited learnset" is on the glossary's Avoid list. |

## Round 2

| # | Question | Options | Decision |
|---|---|---|---|
| Q11 | Do ancestors change default scope or `learnsets.versionGroups`? | (a) no, both count only the forme's own owned or borrowed data, and an explicit group still adds ancestor records; (b) yes | (a). The option is a view over the result and never changes which group answers. `borrowedFrom` stays about borrowing. |
| Q12 | Cycle safety | (a) client visited set, no new build rule; (b) validator rejects cycles in chain edges | (a). PokeAPI evolution rows name only the evolved species; the from side is its one `evolves_from_species_id`, so edges form a tree. Every Evolution has a current method unless an exceptions entry lists it, so the @pkmn `prevo` cross-check covers every edge outside that list. (Reason corrected after audit round 1, which noted the cross-check sees only current-method edges.) |
| Q13 | Typing of `fromPrevo` | (a) optional field on the one record type, like `event`; (b) overloads | (a). |

No questions remained after round 2.

## Checks after audit round 1

- `pokemonevolution(limit: 3)` returns `evolved_species_id` with the species' `evolves_from_species_id` (ivysaur from 1, venusaur from 2, charmeleon from 4). The row has no from-species column of its own.
- scarlet-violet egg rows: `pichu` has flail, present, fake-out, charge, wish, tickle and disarming-voice; `pikachu` has none. This backs the CONTEXT.md example.
