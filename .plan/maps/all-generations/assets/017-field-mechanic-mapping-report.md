# Decision report: Map history fields to the mechanics that govern them

Auto mode. The main thread asked one round of ten questions with a recommendation each. A grilling subagent on `sonnet` accepted all ten and added checks. A single-mode council (one `haiku` seat) audited in two rounds: DISAPPROVE 6, then APPROVE 8.

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Where the mapping lives | spec table; `@mechanic` tag; both | both: the spec table, enforced by an `@mechanic` tag beside `@history` | main thread, subagent accepted |
| 2 | Field or part governance | field and part scopes with `null` for `hiddenAbilityUnreleased`; leave the flag missing | field and part scopes, checked on resolved values; storage may derive the nulls | main thread, subagent accepted |
| 3 | `eggGroups` | `breeding` key with Gen 1 `absent`; same key with Gen 1 `not-in-sources`; no key | `breeding` key, Gen 1 `absent`, on condition that PokeAPI has 0 Gen 1 egg rows. The query returned 0 of 8,280 learn rows | main thread, subagent tightened |
| 4 | `evYield` | `effortYield` key; no key; current yield in Gens 1 and 2 | `effortYield` key with `present` and `not-in-sources` only | main thread, subagent tightened |
| 5 | `fling` and `naturalGift` | move presence governs, snapshot `naturalGift` becomes `null`; keep the values; strip only before Gen 4 | move presence governs | main thread, subagent accepted |
| 6 | Type references | type presence filters values and `damageTaken` keys | accepted; the build fails on an absent type | main thread, subagent added the failure |
| 7 | Curse's `???` type | new record with ID `unknown`; Normal; unsourced; `null` | new record, ID `unknown`, with `{}` normalised in the devices table | main thread, subagent accepted |
| 8 | Gimmicks | no key; gimmick keys | no key, since presence covers them | main thread, subagent accepted |
| 9 | Fields with no governor | the listed set | accepted; `baseStats` listed as a shape governor; flags stay raw | main thread, subagent corrected |
| 10 | Type chart settled | yes, with listed limits; add a status-immunity field | yes; weather and status keys named as dropped on purpose | main thread, subagent accepted |

## Audit

- Round 1, DISAPPROVE 6. Blocking: the `effortYield` citation did not cover Gen 4 or Gen 9 (fixed by stating PokeAPI's past-row rule), and the type chart comparison was not reported (fixed: `@pkmn/data` matches all six `typeefficacypast` rows). Minor, all fixed: gimmick fields outside their generations, the breeding inference label, and `naturalGift` counts for Gens 4 to 7.
- Round 2, APPROVE 8. Two minor problems. Rebutted: the 27, 8,280, 105 of 251 and 478 counts came from queries this session ran and appear in the round 1 evidence. Declined: the gimmick field value outside its generation is defined, because a current-only field holds the same value in every group.

## Measurements

PokeAPI GraphQL (`pokemonstatpast`, `pokemonmove`, `movechange`, `typeefficacypast`) and `@pkmn/dex` 0.10.x with `@pkmn/data`, run on 2026-12-02.
