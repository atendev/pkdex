# Decision report: Decide the shape of Shadow moves and the Shadow type

Ticket: [016](../tickets/016-shadow-moves-and-type.md). Auto mode. The main thread wrote the questions and recommendations. A grilling subagent on `sonnet` answered two rounds. A single-seat council (`claude` seat on `haiku`, single mode as the user chose) audited the result. The gate used was the wayfinder-runner council audit. The repo has no workflow file that defines one.

## Facts gathered

The main thread queried PokeAPI GraphQL (`graphql.pokeapi.co/v1beta2`) and `@pkmn/dex` directly. It started no research subagent.

- 18 Shadow moves (ids 10001 to 10018), all generation 3 and type `shadow`. PP is null on all of them. There are no `movemeta`, `movechange`, flavor text, machine or learnset rows, and no version group split.
- The `shadow` type has no damage class, no efficacy rows in either direction and no Pokémon.
- Target agreement with `@pkmn`: `opponents-field` is `foeSide` 4 of 4, `entire-field` is `all` 20 of 20, and `selected-pokemon` is `normal` on 594 of 620 (233 of 245 in Gen 3).
- The effect prose has no markup and no `$effect_chance` placeholder.

## Decisions

All decisions came from the main thread's recommendation, and the grilling subagent accepted each one.

| # | Question | Options | Choice |
|---|---|---|---|
| 1 | Where Shadow values sit, given no `@pkmn` Gen 9 values | PokeAPI values at top level, unsourced fields named in the Colosseum and XD overlays; empty top level; a separate store | PokeAPI at top level at `generation` granularity. The Snapshot term is amended. |
| 2 | TypeScript shape | optional fields on every record; discriminated unions; a separate entity kind | `StandardMove \| ShadowMove` and `StandardType \| ShadowType` |
| 3 | Shadow move field mapping | the mapping as written; also derive structured effects from effect ids through a curated table | The mapping as written, with no effect-id table. Ten effect and flag fields plus `pp` are unsourced. |
| 4 | Target names | cited mapping table with a strict-majority check; raw PokeAPI names; unsourced | Cited table `tables/pokeapi-move-targets.json` |
| 5 | Colosseum vs XD split | same values in both with gap rows; XD only; `unknown` in both | Same values in both, two gap rows |
| 6 | Shadow type's own `damageTaken` | unsourced; neutral like `???`; `null` | Unsourced |
| 7 | Groups that list the Shadow type | derived from Shadow move presence; stored table row; `introducedIn` rule | Derived, with a build check |
| 8 | Shadow column of the chart | `unsourced` names the key path `damageTaken.shadow`; fixed exemption; whole field unsourced; ship `1` | Key path in `unsourced`. The Unsourced field term is amended. |
| 9 | Move category in Colosseum and XD | keep `by-type` with a Shadow exception; category unsourced; rows to `not-in-sources` | Keep `by-type`. Shadow moves take PokeAPI's per-move class. |
| 10 | Crosswalk | remove both drops | Removed. The subagent added an assertion that any PokeAPI move id over 10000 outside the 18 fails the build. |
| 11 | Shadow Pokémon | gap row; out of scope; new ticket | Gap row, not modelled |
| R2-1 | `never` declarations on the Shadow variants | declare `?: never`; leave the keys undeclared | `?: never` |
| R2-2 | `???` and the Shadow key | `???` names `damageTaken.shadow` unsourced; `shadow: 1` | Unsourced. This supersedes part of 017's normalisation wording. |
| R2-3 | Effect chance 10 on three moves | do not ship; an `effectChance` field; `ailments` with only a chance | Do not ship. It goes on the gap row. |
| R2-4 | Gap rows | five rows; fold per-game list and values into one row | Five: one rewritten, four new |
| R2-5 | Glossary | Snapshot, Unsourced field, new term Shadow move; the first two only | All three |
| R2-6 | Surfaced work | no new tickets, notes to 010 and 011; a new task ticket | No new tickets. The subagent added the storage note on PokeAPI top-level values. |

## Audit

| Round | Verdict | Score | Problems | Handling |
|---|---|---|---|---|
| 1 | DISAPPROVE | 6 | 1. Blocking: the answer credited 017 with a narrower `???` normalisation than 017 states. 2. Minor: absent vs `never` unclear for `num`, `pp`, `flags`. 3. Minor: the report link and council claim were not yet evidenced. 4. Minor: the by-type exception was not tied to the mechanics table. | 1 fixed: the answer now says it supersedes that part of 017, and why. 2 fixed: `num` is absent and not a history field, the others are unsourced. 3 rebutted: the report is written after approval and lands in the same commit. 4 fixed: the two `moveCategory` rows add the exception to their `reason`. |
| 2 | APPROVE | 8 | 1. Minor: check that the map allows superseding by name. 2. Minor: gimmick fields "absent" could read as 006's `null`. 3. Minor: the council claim was stated before the audit ran. | 1 rebutted: the map's Notes allow it, and 007 and 008 already supersede earlier wording by name. 2 fixed: the gimmick fields are current-only under 017, never `null`, and left off Shadow records. 3 declined: the claim is true in the commit that carries it. |
| 3 | APPROVE | 8 | 1. Minor: the seat could not read the map's supersession line and accepted it on the main thread's quote. | Declined: the main thread checked the line in `map.md` Notes. |

## Declined minor problems

- Round 2, problem 3: the Answer states the council audit before it ran. The claim is true in the commit that carries it.
- Round 3, problem 1: the seat took the map's supersession line on trust. The main thread checked it.

Council result: `COUNCIL APPROVE | round 3 single-mode (haiku) | claude 8 | gemini skipped | gpt skipped`.
