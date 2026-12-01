# Decision report: Canonical ID scheme

Ticket: [Canonical ID scheme](../tickets/006-id-scheme.md). Mode: auto. The main thread wrote two grilling rounds with options and recommendations, a Sonnet grilling subagent answered them, and a single-mode council (Claude seat on Haiku) audited the result. Questions, counts and the subagent's answers: [grilling log](./006-id-scheme-grilling.md). Measurement scripts: [006-id-scheme-scripts](./006-id-scheme-scripts/README.md).

Audit: APPROVE in round 3, single mode (Claude seat on Haiku). Scores: claude 8, gemini -, gpt -. No minor problems declined.

## Decisions

| # | Question | Options | Choice | Decided by |
|---|---|---|---|---|
| 1 | Canonical format | Showdown id; PokeAPI name; pkdex-owned slug from the @pkmn name | pkdex-owned slug | main thread recommended, grilling subagent accepted |
| 2 | Derivation and charset | one `toId` rule; rule plus override table | one rule, charset `^[a-z0-9]+(-[a-z0-9]+)*$`; the build fails on a collision, an empty result or an all-digit ID; fixture tests pin it | main thread; subagent added the empty and all-digit checks and the fixtures |
| 3 | Forme IDs | flat `<species>-<forme>`; composite key; PokeAPI style | flat string; the default forme takes the species ID; `species` field is authoritative; prefix assertion | main thread; subagent added the prefix assertion |
| 4 | Appearance IDs | local key; global in the forme namespace; global in its own namespace | local key, referenced as a (forme, appearance) pair; attached to the default forme | main thread; subagent asked for the owner rule, which the main thread verified (all 13 owners are default formes) |
| 5 | Default look | no appearance record; a record such as `meadow` | no record; no appearance ID may equal `toId(baseForme)` | main thread; subagent added the check |
| 6 | Alternate IDs | none; `sourceIds` on each record; build-only crosswalk | `sourceIds.showdown` (required for @pkmn entities) and `sourceIds.pokeapi` (one name, absent if no row) | main thread; subagent made `pokeapi` a single string and `showdown` required |
| 7 | Crosswalk | exact match plus explicit table; suffix rules; data heuristics | exact match plus a table of `map`, `appearance`, `merge`, `split` and `drop` entries, with drops allowed as predicates | main thread; subagent added stale-predicate failure and the `split` exemption from uniqueness |
| 8 | Which PokeAPI rows must be accounted for | closed and open resources; all closed; only referenced rows | closed: pokemon, species, forms, moves, abilities, types, natures, egg groups. Open: items, until the Item data fog resolves | main thread; subagent accepted |
| 9 | Owner of an ID | one rule; per-entity owner list | @pkmn name when @pkmn has the entity, else the PokeAPI name; so egg groups read `human-like`, not `humanshape` | main thread, round 2, replacing the round-1 owner list; subagent accepted |
| 10 | Unresolved references | drop; warn; fail | fail the build after a referential-integrity pass that reports every failure at once | main thread; subagent listed the reference fields |
| 11 | Reference shape | bare ID; typed prefix | bare ID; separate namespaces; learnset keys are forme IDs | main thread; subagent named the learnset rule |
| 12 | Typed Hidden Power | one move; 17 records | one `hidden-power`, deduped by @pkmn id | main thread; subagent added the dedupe rule |
| 13 | Stability | follow the source with an ID diff; freeze with a renames table | follow the source pre-1.0; the build writes an ID diff that never fails it; release ticket decides the rest | main thread; subagent accepted |
| 14 | Legacy helpers | delete; repair `showdownSlugify` | delete all of them; a lint or grep check stops new string-built IDs; sprite keys come from the Sprite model | main thread; subagent added the check |

## Evidence

- `toId` gives no collisions in 1,416 species and formes, 951 moves, 317 abilities or 581 items. It matches the PokeAPI name for 1,262, 883, 312 and 530 of them.
- Removing the dashes gives the Showdown id for every entry except the 16 typed Hidden Power entries.
- PokeAPI rows with no exact match: 89 of 1,351 pokemon, 55 of 938 moves, 62 of 374 abilities and 1,692 of 2,223 items. Most are default-forme suffixes, Z-move physical and special rows, Shadow moves, Conquest abilities, and items @pkmn doesn't model.

## Audit

- Round 1: DISAPPROVE, score 7. A blocking problem said the decision report linked from the ticket did not exist. The main thread rebutted it, because the runner writes the report at the commit gate, after approval. A minor problem said the counts could not be reproduced. Fixed by committing the four measurement scripts with run instructions.
- Round 2: APPROVE, score 8, with three minor problems. The ticket listed `egg-group` as a closed resource and the log's round-2 question did not. Rebutted, because the subagent's round-2 answer added it. The PokeAPI `unknown` and `shadow` types had no drop entry. Fixed in the ticket. The report link was still unverified. Fixed by writing this report.
- Round 3: APPROVE, score 8. Its one minor problem was the unfilled audit placeholders in this report, which are filled now.
- The main thread also added `// @ts-nocheck` to the scripts so they can't affect a root `tsc` run.

## Left for other tickets

- Client API contract: whether lookup accepts source IDs or a joined appearance string, and the branded ID types.
- Sprite model: sprite keys from @pkmn `spriteid` and PokeAPI sprite fields.
- Pipeline and validation: where `toId`, the crosswalk checks, the referential-integrity pass and the ID diff run.
- Release and versioning: what an ID removal means, and whether 1.0 adds a renames table.
- Item data fog: which PokeAPI-only items become records.
