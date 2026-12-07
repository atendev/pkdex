# Decision report: Fix the Let's Go move roster

Cause: the gen7letsgo `Moves` table has 18 rows and marks no move absent, so presence fell back to the Gen 7 dex.

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| What decides a Let's Go move? | Mod learnsets; PokeAPI learnset rows; a hand list | Mod learnsets, the rule Legends: Arceus already uses (226 moves). PokeAPI names 223, all inside them. | Main thread |
| Struggle, which no learnset lists | Cited `present` entry; hardcode; leave absent | Cited entry in `exceptions/presence-unknown.json`. The roster is 227. | Main thread |
| Celebrate (Chansey event move) | Keep; exclude | Keep, the mod lists it. | Main thread |
| Guard against source drift | New listing check; none | `presence:lets-go-listing` fails when PokeAPI teaches a move the roster lacks. It shares code with the Z-A check. | Main thread |
| `verdictOf`'s `allow` argument | Keep; remove | Removed, nothing used it. | Main thread |

Evidence: full offline build on cached data exits 0. The roster holds 227 moves without Fling or Natural Gift, no shipped Let's Go learnset names a move outside it, and item `fling` reads `did-not-exist` for Let's Go. 1073 tests pass, typecheck and fingerprint are clean.

Skipped gates: none beyond those the master's brief replaced (commit question, CI).

## Audit

Council APPROVE in round 1, full-mode: claude 8, gemini 10, gpt 9. No blocking problems.

Declined minor problems:

- claude: an empty mod `Learnsets` table would bring back the Gen 7 list. Rebutted: the learnset branch of `createVerdict` never falls back, so an empty table makes every move absent.
- claude: the Struggle citation rests on a game rule, not a source row. No source lists Struggle in any learnset, so there is no row to cite.
