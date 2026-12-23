---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/153-shadow-move-colosseum-history-report.md, ../assets/167-shadow-moves-colosseum-roster-report.md]
---

# Decide whether the 17 Shadow moves other than Shadow Rush leave Colosseum's roster

## Question

[Decide whether Shadow moves carry a Colosseum history](./153-shadow-move-colosseum-history.md) surfaced this. Decide whether those moves read absent in Colosseum.

## Answer

**Yes. The 17 read `absent` in Colosseum, and Shadow Rush is the one Shadow move present there.** XD keeps all 18. Pokemon-XD-Code's Colosseum move list decides it, and Bulbapedia's Shadow move page must agree.

Decided in auto mode: a grilling subagent on `sonnet` answered two rounds, and a council checked the result ([report](../assets/167-shadow-moves-colosseum-roster-report.md)). Nothing is built here. This replaces "Colosseum and XD read the same 18 moves" in [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md), and answers the presence question [Decide whether Shadow moves carry a Colosseum history](./153-shadow-move-colosseum-history.md) left open.

### Evidence

| Source | Colosseum | XD |
|---|---|---|
| Pokemon-XD-Code at the pinned commit `ecb439a6`, `JSON/<game>/Original Moves.json` | 358 slots: Shadow Rush at 356, then `????` at 357. No other Shadow move | all 18, at 356 to 373 |
| The same repository's code (`enums/XGMoves.swift` lines 11 and 12) | first and last Shadow move index both `0x164` (356) | `0x164` to `0x176` (356 to 374). 374 is the unused entry after the last Shadow move, as `tables/xd-code-moves.json` records, so 18 are real |
| Bulbapedia's Shadow move page, revision 4371142 | "there is only one Shadow move", Shadow Rush. One table row | 18 table rows |
| The Shadow Pokémon rosters pkdex ships, from Bulbapedia's own list page | all 51 Pokémon hold Shadow Rush and no other Shadow move | 83 Pokémon, who use all 18 between them |
| Almar's Guides' lists | Shadow Rush only | all 18 |

Serebii and the Smogon guide list no other Shadow move in Colosseum either (`docs/limitations.md`). PokeAPI is the only reason the 17 read `present`: it gives the moves for generation 3 with no split by game. `unknown` would hide a fact that the game's own move list and four guide sites (Bulbapedia, Almar's, Serebii, Smogon) give. The last two were not read again for this ticket.

### Rules for the build

1. **The list only removes.** PokeAPI's 18 Shadow moves are candidates in both games, as today. A move with no row in a game's own complete move list is `absent` there. A row still never proves that a move is present, so ADR 0005's presence rule stands. The ADR gets this one addition, and the code limits it to the Shadow moves of these two games.
2. **Lists.** Colosseum's is `JSON/Colosseum/Original Moves.json`, a new file from the pinned commit. XD's is the move table the build already reads, through `tables/xd-code-moves.json`. A Colosseum name resolves to a Shadow record by the ID rule. Only join keys are kept, and the file's sha256 joins the source manifest. The file has a trailing comma, so plain `JSON.parse` rejects it. The extract fails if the list is not 358 long or names no Shadow move. The slots `-` and `????` match no record.
3. **Cross-check.** The Shadow moves left in each game must equal the rows Bulbapedia's Shadow move page gives that game, or the build fails. When the page is missing, the list decides alone and the build adds a `warn` finding, as `shadow:colosseum-rush` does. The XD-Code file is required, as its other files are.
4. **Check 31.** Each game's present Shadow moves equal the set its XD-Code list gives, read from the list and not written as a literal, so the check runs the same with or without the Bulbapedia page. Rule 3 does the comparison with Bulbapedia. Both games have at least one. No other group has any. A test holds the Shadow type present in Colosseum.
5. **New check.** Every Shadow move in a `shadowPokemon` row is present in that row's game.
6. **Views.** In Colosseum the 17 give the standard `absent` stub. They get no overlay and no `history`. Their records, `introducedIn: 3` and XD's view do not change.
7. **Shadow type.** It stays present in both games, since Shadow Rush is. The `damageTaken.shadow` markers stay, because they are written by game and not by move.
8. **Ordinary moves.** Colosseum's stay `unknown`, and `moves` coverage stays `partial` with the scope "Shadow moves". The list has a row for all 354, and a row proves nothing.

### Excluded

`unknown` for the 17. Leaving them `present`. Bulbapedia's page as the only decider. Seventeen hand-written `absent` entries in `exceptions/presence-unknown.json`. A hard-coded constant. Letting a row prove presence.

### Surfaced

- **Build the Colosseum absence of the 17 Shadow moves** (task). The rules above: the XD-Code extract, its cache key and CI fixture, `scripts/presence/sources.ts`, check 31 and the new roster check, the `moves` reason and source in `tables/presence-coverage.json` for both games (its source list has no XD-Code name yet), cited presence facts for one absent move and for Shadow Rush, ADR 0005, spec 6 and 9.2 and Appendix A row 31, `docs/limitations.md` (the line that leaves the 17 as they are), the "Which Shadow moves each game has" gap row, the `ShadowMove` doc comment and the changelog.

Timing: wall 7m, active 6m, user 0s, wait 1m, blocked 0s | grill 2m, audit 4m (2 rounds) | tools 59 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 196k | cost $2.62 opus-5-6 + $0.01 haiku-5-5 + $0.11 sonnet-5-5
