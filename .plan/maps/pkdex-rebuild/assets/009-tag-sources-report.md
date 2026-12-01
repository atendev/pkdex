# 009 Tag sources: decision report

Auto mode. The main thread wrote the questions and recommendations. A Sonnet grilling subagent answered them over two rounds. A single-mode council (Claude seat, Haiku) audited the result. The facts and full Q&A are in the [grilling log](./009-tag-sources-grilling.md).

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| Q1 | Where may a tag come from? | source flag only; flag or curated table; keep heuristics | Flag or curated table. A table may name roots that expand along the evolution model. No heuristics. | Main thread recommended, subagent amended (evidence per entry, root expansion) |
| Q2 | Which entities carry tags? | species, moves, abilities; species only; typed booleans | Species only. Moves and abilities keep raw @pkmn `flags`. | Subagent accepted |
| Q3 | Forme tags (mega, gmax, regional ...) | drop; compute from fields | Drop. `kind`, `region`, `revertsTo` and appearances hold the facts. | Subagent accepted |
| Q4 | Legendary and mythical | PokeAPI with @pkmn cross-check; split sub/restricted; @pkmn | PokeAPI `is_legendary`/`is_mythical`, report-only cross-check. No split. | Subagent accepted |
| Q5 | Paradox and Ultra Beast | @pkmn plus additions table; PokeAPI genus; full table | @pkmn plus a 4-entry Paradox additions table. Genus cross-check with a Koraidon/Miraidon exclusion. | Subagent accepted, added the exclusion |
| Q6 | Baby | PokeAPI `is_baby`; drop | PokeAPI `is_baby` | Subagent accepted |
| Q7 | Starter | 27 roots expanded along chains; 27 only; drop | 27 roots expanded along the evolution model, defined as "member of a first-partner line" | Subagent accepted, renamed the definition |
| Q8 | Pseudo-legendary | drop; 10-line table | Drop | Subagent accepted |
| Q9 | Move Z/Max/signature tags | `gimmick` field; small tag array | `gimmick?: "z" \| "max"`. `signature` dropped. | Subagent accepted, made `gimmick` canonical |
| Q10 | Validation and exposure | closed union with checks; data-tree closed set | Closed union. Fail on undeclared or never-produced tags. | Subagent accepted |
| Q11 | Item tags | leave to 018; decide here | Leave to Item data scope, with the known bugs handed on | Subagent accepted |
| NEW1 | Tag invariants | | Legendary/mythical, baby/legendary-or-mythical and ultra-beast/paradox overlaps are errors | Subagent proposed, main thread accepted |
| NEW2 | Forme tags | | Formes expose no tags, and the spec says so | Subagent proposed |
| NEW3 | Tag renames | | Renaming or removing a tag value is breaking | Subagent proposed |
| NEW4 | Provenance | | In the build report, not on records | Subagent proposed |
| R2-1 | Ultra Beast cross-check | none; 11-entry table | None (PokeAPI has no signal). Count pinned at 11. | Subagent accepted. Its round-1 genus check was wrong, and the main thread corrected it with a measurement. |
| R2-2 | Empty declared tag | exceptions file; new allowlist | Existing exceptions file, entity type `tag` | Subagent accepted |
| R2-3 | Formes index `region` | add; leave out | Add | Subagent accepted |
| R2-4 | Invariant severity | error; report-only | Error | Subagent accepted |
| R2-5 | Forme filter by species tag | two steps; copy tags | Two steps, documented | Subagent accepted |
| R2-6 | Table evidence | official or measured source with date; any URL | Official or measured source with date | Subagent accepted |

## Audit

- Round 1: DISAPPROVE, 7. Problems: the report link didn't resolve (fixed, this file), the starter count of 81 was unmeasured (fixed with `starter-lines.mjs`: 27 roots, 81 members), and the starter entries had no evidence rule (fixed in the log and Answer).
- Round 2: APPROVE, 8. One minor problem, declined: the starter evidence is stated as a rule ("game text", date checked) and not itemized per entry with the game title. This ticket sets the evidence rule. The checked-in table, written during implementation, carries the per-entry citation.
- Seats: Claude (Haiku) 8. Gemini and GPT did not run (single mode).

## Assumptions

- Item data scope applies the same policy to item tags and takes the 25 never-produced item tags and the unawaited load as known bugs.
- Copyrighted content doesn't affect tags. The genus is read only for a build-time cross-check and never shipped.
