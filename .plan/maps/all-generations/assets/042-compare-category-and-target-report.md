# Decision report: compare move category and target by version group

Ticket: [Compare move category and target by version group](../tickets/042-compare-category-and-target.md). Auto mode. A task ticket, so there was no grilling.

## Audit verdict

APPROVE in round 2 of 5: claude (haiku) 8, gemini 10, gpt 10, all three seats.

Round 1 (previous thread): gpt APPROVE 10, claude DISAPPROVE 6, gemini DISAPPROVE 7.

## Decisions

| Question | Options | Choice and reason | Who | Audit |
| --- | --- | --- | --- | --- |
| Where are category and target compared? | every reference group; scarlet-violet only | Scarlet-violet only. PokeAPI keeps no history of either, as with priority. | implementer | held |
| What is category before Gen 4? | PokeAPI damage class; `@pkmn` | `@pkmn`'s type-derived value (spec 5, ticket 006). The test uses Crunch: special in FireRed/LeafGreen, physical in Scarlet/Violet. | implementer; test move changed after gemini round 1 | fixed |
| How are PokeAPI targets read? | rename in code; cited table | `tables/pokeapi-move-targets.json`, each row citing its agreement count. An unmapped target or an unreached value fails the build. | implementer (ticket 016) | held |
| What if PokeAPI cannot tell two `@pkmn` targets apart? | excuse each move; let a row cover the value | A row's `covers` reads as the held value, only for `any` and `allyTeam`, which PokeAPI has no target for. | main thread | claude minor, declined |
| Does `user-and-allies` cover `allySide`? | keep covering; compare | Compare. PokeAPI has `users-field` for a side, so Magnetic Flux and Gear Up are excused conflicts. | gemini round 1 (blocking), main thread | fixed |
| What backs a target conflict's winner? | name a check; say none | No check source covers Scarlet/Violet move targets, and each of the nine reasons says so. | gemini round 1, main thread | fixed |
| Are the cited counts right? | trust; recount | Recounted over the built move records. `all-opponents` was 59 of 60 and is 60 of 61. The `entire-field` and `opponents-field` rows gained their Gen 3 share. | main thread | held |
| Do the Bide and Curse citations hold? | change the table; leave it | Leave it. The pinned cache and fixtures give Bide as `normal` with no change row, and Curse as `ghost` with an `unknown` row at `black-white`. | implementer, main thread | claude and gpt held |
| Which fixture rewrites are kept? | all; move values only | Only `moveValues.json.gz`. Its 938 rows equal the old ones once `movedamageclass` and `movetarget` are dropped. | implementer, main thread | claude round 1, rebutted |

## Results

Nine target conflicts are excused, all won by `@pkmn`: Coaching, Curse, Doodle, Dragon Cheer, Gear Up, Magnetic Flux, Matcha Gotcha, Take Heart and Tera Starstorm. Category had none. The offline build and typecheck pass; 679 tests pass and 1 is skipped. The build fails with `history:conflict` when the Magnetic Flux entry is removed.

## Declined minor problems (claude)

- Covered values (24 `any` moves, plus `allyTeam`) agree by construction. PokeAPI has no target to compare them with.
- The `all-allies` row has no majority (1 of 3). Its source says so. The spec's strict-majority check names three other rows and belongs to [Build Shadow moves and the Shadow type](../tickets/030-shadow-records.md).
- The skipped test was not named in the evidence. This ticket's diff adds no skip; the suite's skips are `skipIf` guards on a missing build or `zip`.

## Rebutted in round 1 and dropped by claude in round 2

Bide and Curse check not shown; binary fixture refetch unverifiable; `reference` no longer wrapped in `defined()` (both spread sources already return `defined()` results).

## Note for the Shadow ticket

`tables/pokeapi-move-targets.json` and `scripts/history/targets.ts` now exist. The strict-majority check (spec appendix row 78) is not built. Its `selected-pokemon` evidence reads 594 of 620 for Gen 9; over today's built records it is 612 of 638. The Gen 3 share, 233 of 245, matches.

## Gates

The runner's rules applied. The commit gate was skipped in auto mode, and CI was not run: the master runs it on the merged batch.
