# Decision report: ticket 167, the 17 Shadow moves in Colosseum

Audit: APPROVE at round 2 (claude 8, gemini 9; gpt skipped, Copilot credits 17). Round 1: claude 8 APPROVE, gemini 7 DISAPPROVE, on XD's index range (373 against 374: slot 374 is an unused entry). Fixed with it: the source count, the `warn` finding, and which list check 31 reads.

Recommendations are the main thread's. "Grilling" is the subagent on `sonnet` that answered for the user.

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | What do the 17 read in Colosseum? | absent; unknown; present | absent | grilling accepted |
| 2 | What decides it? | XD-Code's Colosseum list with Bulbapedia as a failing cross-check; Bulbapedia alone; 17 hand entries; a constant | XD-Code with the cross-check | grilling accepted |
| 3 | Does that break ADR 0005's "a row never decides" rule? | a missing row proves absence, a row proves nothing; rows prove presence too | the first | grilling accepted, asked for a limit on scope (row 10) |
| 4 | XD | same rule; leave hard-wired | same rule, no value changes | grilling accepted |
| 5 | Check 31 and a new roster check | | both. The expected sets come from the sources | grilling accepted and added the "no literal" rule |
| 6 | A missing Bulbapedia page | the list decides and the build warns; all unknown | the first | grilling accepted |
| 7 | What a Colosseum view returns | `absent` stub, no overlay | as asked | grilling accepted |
| 8 | Follow-ups | one build task; also a ticket on ordinary moves | one build task | grilling accepted |
| 9 | What makes a move with a row present? | PokeAPI's 18 as candidates, as today; Bulbapedia's row | PokeAPI | grilling accepted |
| 10 | Scope of the ADR addition | the Shadow moves of the two games; every table | the two games' Shadow moves | grilling accepted |
| 11 | How the lists are read | | rule 2 of the answer | grilling accepted |
| 12 | A limitations line saying Colosseum numbers could settle the ordinary moves | add; drop | drop. A table with numbers is still rows | grilling accepted |

Checked at grilling's request: the Shadow type does not depend on the 17. `scripts/history/typeOverlays.ts:15` and `:35` write its markers by group, and `src/viewEntities.ts:46` needs one present Shadow move.

Evidence read 2026-12-23: Pokemon-XD-Code's two `Original Moves.json` files, `enums/XGMoves.swift` and `Objects/data types/enumerable/XGMove.swift` at the pinned commit; the Colosseum list's sha256 is `4bc42da6a1dd60ef65f4c544e9f0ab53f1c139b10820d2841bfd0ef29ea840d4`. Bulbapedia's Shadow move page through its API. The committed fixtures for Bulbapedia's Shadow Pokémon list and Almar's lists. Serebii and Smogon were not read again: `docs/limitations.md` records them.

Also changed: the Shadow move entry in `CONTEXT.md`, which said the moves are present in both games.

Skipped gates: user interview (auto mode), unslop on this report, CI and tests (no code changed; the master's overrides).

Declined minor problems:
- `docs/limitations.md` still says a list never decides presence (claude, round 1). The build task names that line.
- The ADR addition was ruled in auto mode, not by the user (claude, rounds 1 and 2). That is how auto mode works, and the ticket says so. **The user may want to look at rule 1.**
- `CONTEXT.md` is ahead of the build (gemini, round 1, dropped in round 2). The entry states a fact of the games.
