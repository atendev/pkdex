# Prevo egg move resolution: decision report

Ticket: [Prevo egg move resolution](../tickets/024-prevo-egg-move-resolution.md). Run in auto mode as a child of wayfinder-master on 2026-12-02. The grilling log with every option is [024-prevo-egg-move-resolution-grilling.md](./024-prevo-egg-move-resolution-grilling.md).

## How it ran

- The main thread queried PokeAPI GraphQL for egg rows on evolved species per version group before writing questions. It found 21 to 119 such rows in each Gen 2 to 8 group (the incense-baby chains) and none in Scarlet/Violet.
- The main thread wrote two rounds of questions with options and recommendations. A sonnet grilling subagent decided each one, and it accepted all 13 recommendations.
- The council audit ran in single mode, with only the Claude seat on haiku. Round 1 gave DISAPPROVE with a score of 7. Round 2 gave APPROVE with a score of 8.
- The runner's commit gate question was skipped under the master's brief, which says to commit every time. CI steps 6 and 7 were skipped because the repo has no test CI and the brief forbids starting runs.

## Decisions

| # | Question | Options | Choice | Made by | Audit |
|---|---|---|---|---|---|
| 1 | Where does resolution live? | option on `learnsets.get`; separate `learnsets.eggMoves`; callers walk `evolution.evolvesFrom` | `learnsets.get` option | main thread recommended, grilling subagent accepted | approved |
| 2 | Which methods carry down? | `egg`; `egg` and `light-ball-egg`; every method | `egg` and `light-ball-egg`, a client constant | same | approved |
| 3 | Which Evolutions does the walk follow? | all, ignoring method `versionGroups` and `current`; only those with a method in the group; only current | all | same | approved after the round 1 fix to its reason |
| 4 | Record shape | `{ move, method, fromPrevo }` with own or borrowed records winning; a separate array; one record per ancestor | `fromPrevo` records | same | approved |
| 5 | Which group do ancestors use? | the group the result names; each ancestor's own default | the result's group | same | approved |
| 6 | Data tree needs | nothing new; a `forme-prevos` index; a build-time copy | nothing new, plus two fixture test cases | same | approved |
| 7 | `moves.learners` option? | no in 0.x; expand through chains; precompute | no in 0.x | same | approved |
| 8 | `method` and `includeEvents` | `method` filters added records and prevo events never join; the option ignores `method`; prevo events join | the first | same | approved |
| 9 | "First stage only" wording | restate and supersede; leave it | restate and supersede | same | approved |
| 10 | Names | `includePrevoEggMoves` and `fromPrevo`; `includeInheritedEggMoves`; `eggMovesFromPrevos` | `includePrevoEggMoves`, `fromPrevo`, glossary term "Prevo egg move" | same | approved |
| 11 | Do ancestors change default scope or `versionGroups`? | no; yes | no | same | approved |
| 12 | Cycle safety | client visited set; a validator cycle rule | visited set | same | approved after the round 1 fix |
| 13 | Typing of `fromPrevo` | optional field like `event`; overloads | optional field | same | approved |

## Audit findings

- **Round 1, blocking, fixed.** The seat found that the "no build check" reason relied on the @pkmn cross-check, which compares only current-method edges, while the walk also follows non-current edges. The main thread queried `pokemonevolution` and confirmed that rows carry only `evolved_species_id`, so the from side is the species' single `evolves_from_species_id`. The reason now cites that, plus spec section 8.4's rule that every Evolution has a current method unless an exceptions entry lists it.
- **Round 1, minor, fixed.** The glossary example "an egg move of Pichu on Raichu" was unbacked. It became Fake Out on Pikachu in Scarlet and Violet, which the query confirms (Pichu has the egg row and Pikachu has none).
- **Round 2, minor, declined.** The seat noted that one parent pointer per species does not by itself rule out a cycle, and that the argument is species-level while the walk is forme-level. It was declined because the visited set guarantees termination whatever the data holds, and the seat said the decision stands.

## Files changed

- The ticket file gets its Answer and asset list.
- [Learnset model](../tickets/007-learnset-model.md) gets two `Superseded by` notes, one under the egg-move paragraph and one under its "Handed on" line.
- `spec.md` changes in sections 7.5, 8.5 and 14.6, and G1 in section 19.2 is marked resolved. The ticket index in section 18 and the map are left to the master.
- `CONTEXT.md` gains the term "Prevo egg move".
- The grilling log and this report are new assets.

## Left for the master

- Add the Decisions line to `map.md` and drop this ticket from "Not yet specified".
- No tickets were surfaced.
