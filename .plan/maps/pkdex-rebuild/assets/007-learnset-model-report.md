# Decision report: Learnset model

This was a grilling ticket run in auto mode. The main thread measured both sources, wrote the questions, options and recommendations, and a Sonnet grilling subagent answered for the project owner over two rounds. A single-mode council (one Haiku seat) audited the result.

Outputs: the `## Answer` in [the ticket](../tickets/007-learnset-model.md), five new terms in [CONTEXT.md](../../../../CONTEXT.md), and the [sources asset](./007-learnset-sources.md) with the measurements.

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| 1 | Record scope | Per game; per version group; per generation | Per version group. Records never store a generation | Main thread recommended, subagent accepted |
| 2 | Which version groups ship | All 27 with rows; Gen 9 only; Scarlet/Violet only | All 27, as game data keyed by version group, like encounters. Never collapsed into a "current" field | Main thread recommended. The subagent accepted and added the no-collapse rule |
| 3 | Source roles | PokeAPI only, @pkmn events plus a cross-check; @pkmn wins Gen 9; union with source tags; add a legality learnset | PokeAPI is the only source of learn records. @pkmn gives events and a report-only Gen 9 cross-check. No legality learnset. D and V sources dropped | Main thread recommended. The subagent added the allowlist and the rule to resolve delta formes before diffing |
| 4 | Learn-method enum | PokeAPI slugs; tm/hm/tr split; small enum with `other` | PokeAPI slugs that have rows. TM/HM/TR is a machine attribute. The build fails on unknown methods | Main thread recommended, subagent accepted. Round 2 removed `event` |
| 5 | Forme inheritance | Resolved copy on every forme; runtime fallback chain; own or borrow through a stored pointer | Own or borrow per version group. Pointers come only from `revertsTo` or `changesFrom`. No fallback to the default forme | Main thread recommended. The subagent added the per-version-group pointer, chain flattening, cycle rejection and the mega-row check. Audit round 1 changed the pointer to a list |
| 6 | Egg moves through evolution | Store as listed and resolve at query time; flatten at build; leave unsolved | Store as listed. Prevo resolution goes to the evolution model ticket | Main thread recommended, subagent accepted |
| 7 | Events | Event list plus `event` records; `event` records without details; drop | Event list from @pkmn `eventData` (round 1) | Main thread recommended, subagent accepted |
| 8 | Record fields | Move, method, version group, level, order, machine, enhancement level; drop order and enhancement level; keep `generation` and `games` | The first. No `games` array. Level 0 means "on evolution" | Main thread recommended, subagent accepted |
| 9 | Event records | Event list only; event list plus `event` learn records; map events to version groups | Event list only. Events are not learn records, and `event` leaves the enum. Event moves are indexed by move | Subagent raised it as N1. The main thread changed the recommendation and the subagent accepted |
| 10 | Record identity | Unique on (forme, move, method, version group, level) | Accepted. A conflict in `order` or `machine` under the same key fails the build | Subagent raised it as N2 and added the conflict rule |
| 11 | Pointer storage | Store the pointer; materialize at build | Store the pointer. Distribution may materialize copies, marked as borrowed | Subagent raised it as N3 |
| 12 | Default scope | Scarlet/Violet only; first group with data in a fixed order; no default | Fixed order: scarlet-violet, legends-za, then the rest newest first. Champions is never the default. The response names the group it used | Main thread recommended. The subagent added the Champions-only edge case |
| 13 | Cross-check severity | Report with allowlist; hard fail | Report only, as a readable build artifact. Severity goes to the pipeline ticket | Main thread recommended, subagent accepted |
| 14 | Formes with no rows and no pointer | Empty; invent a pointer | Empty. A later-only forme is listed as informational | Main thread recommended, subagent accepted |
| 15 | Pointer to a forme that has nothing in the group | Empty and reported | Empty and reported | Subagent raised it as N4 and recommended it. The main thread accepted |
| 16 | Event identity | Forme plus list index | Accepted. Distribution confirms list order is stable | Subagent raised it as N5. The main thread accepted |

## Evidence behind the choices

- For Scarlet/Violet the sources agree on 43,685 (forme, move) pairs. 41 pairs appear only in @pkmn, mostly events. 334 appear only in PokeAPI, mostly because @pkmn stores some formes as deltas. 301 method-set mismatches are not yet classified.
- @pkmn's gen digit cannot tell Scarlet/Violet from Legends: Z-A or Champions. That rules out generation scoping and @pkmn as the record source.
- Neither source lists egg moves on evolved species in Gen 9, so storing them as listed loses nothing.

## Audit

- **Round 1: DISAPPROVE, score 6.**
  - **Single pointer against a union (blocking).** The Answer said a forme borrows from exactly one forme, then gave Necrozma-Ultra a union of two. Fixed. `learnsetFrom` is a list, and the borrowed learnset is the union of its entries. CONTEXT.md matches.
  - **Takeaway unsupported (minor).** The sources asset blamed most differences on representation, but the 301 method-set mismatches were never broken down. Fixed. The asset now leaves them unclassified, for the build cross-check.
  - **raichu-alola count (minor).** The 102-move figure was @pkmn's count. Fixed. The Answer now rests on raichu-alola having its own PokeAPI rows.
  - **Uncited size (minor).** Fixed. 5.27 MB, cited to the 005 census.
- **Round 2: APPROVE, score 8.**

Council result: `COUNCIL APPROVE | round 2 single-mode (haiku) | claude 8 | gemini skipped | gpt skipped`.

## Declined problems

- **raichu-alola match is inferred (round 2, minor).** The census shows only that raichu-alola is not among the unmatched formes. Declined. The exact-name match (`raichu-alola` to `raichualola`) and its absence from the unmatched list establish it, and the Answer cites that census.
- **"Mostly" for the 334 PokeAPI-only pairs is not counted (round 2, minor).** Declined. The claim only describes the evidence and decides nothing. The build cross-check will classify every pair.

## Handed to other tickets

- Pipeline and validation: fetch the PokeAPI `machine` table, set the cross-check severity and allowlist, and run the mega-row check.
- Field inventory: the meaning of `enhancementLevel` and the event fields.
- Distribution shape: whether to materialize borrowed learnsets, event order stability, and the size of 27 version groups.
- Client API contract: how the default scope and event moves surface.
- Evolution model: query-time prevo resolution for egg moves.
- Canonical ID scheme: the crosswalks for the 47 pkdex keys with no rows and the 31 unmatched @pkmn formes. This Answer assumes canonical forme and move IDs.

## Skipped gates

The commit gate question was skipped under the master's brief (commit every time). No CI ran, because the master runs CI on the merged batch.
