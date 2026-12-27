---
type: grilling
blocked_by: [003-history-key-and-vocabulary]
claimed_by: wfm-all-generations-master-1796244066
assets: []
---

# Decide how wild held items ship

## Question

PokeAPI has wild held items for Gens 3 to 7. What record holds them, is it per version or per version group, and how are the games with no rows marked?

## Answer

Decided in auto mode: the main thread asked two rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The full record is in [the decision report](../assets/009-wild-held-items-report.md). `CONTEXT.md` carries the terms Wild held item and Held item coverage.

### Facts the decision rests on

From PokeAPI `pokemonitem`, read through the build's source cache:

- 5,448 rows over 452 PokeAPI Pokémon and 119 items, in 24 of pkdex's 53 games: the 22 mainline games of Gens 3 to 7, Colosseum (14 rows) and XD (21 rows). The other 29 games have no rows.
- The source's grain is the game (version). The two games of each version group carry the same rows except Diamond and Pearl, which differ in 6 rows each: the Elekid line holds an Electirizer at 50 in Diamond and 5 in Pearl, and the Magby line holds a Magmarizer the other way round.
- Rarity is an integer percent: 1, 5, 50 or 100. No (Pokémon, item, game) repeats, and the rarities of one Pokémon in one game sum to at most 100.
- The Colosseum and XD rows are all rarity 100, and PokeAPI does not say whether those Pokémon are wild. The choice below rests only on the rows being in PokeAPI. Outside lists suggest they are items Shadow Pokémon carry when snagged, but no allowed source says so, and nothing here depends on it.
- The six Minior colour meteor rows that the crosswalk drops (blue, green, indigo, orange, violet, yellow) each carry Star Piece at 5 in Sun, Moon, Ultra Sun and Ultra Moon, the same rows as `minior-red-meteor`, which maps to the kept forme `minior-meteor`.

### The record

- **Per game, not per version group.** Diamond and Pearl differ, so a group key would lose data. This matches encounters and ticket 007, which classed `heldItems` as keyed by its own game, not a history field.
- **`Forme.heldItems` stays a flat `HeldItem[]`** of `{ item, game, rarity }`, one entry per item per game, sorted by game order and then item ID. `rarity` stays PokeAPI's integer percent. The field keeps its name. Its doc becomes "Items Pokémon of the forme hold when the player gets them in a game, as PokeAPI lists them, one entry per item per game. In most games these are wild Pokémon. In Colosseum and XD see the game's held item coverage notes." An item-to-formes index is a question for [Prototype asking the client about a game](./011-client-api-for-games.md).
- **Colosseum and XD rows ship** under the same field. They answer the same question (what item comes with this Pokémon in this game), and the coverage note says what the source does and does not show.
- **A forme with no rows in a `present` game** holds nothing there as far as the source shows, the same reading as an encounter "not found here". Known holes go in coverage notes with a cite.

### The marker: held item coverage

Each game carries `heldItemCoverage: { status, notes? }`, beside `encounterCoverage`. [Choose the storage layout for history](./010-storage-and-schema-version.md) may move it, but it stays per game.

- **Status** is `present`, `absent` or `not-in-sources`. `absent` means the game's version group has mechanics `heldItems: absent`. `not-in-sources` means the game has held items, or ticket 006's mechanics record cannot cite whether it does, and no allowed source lists wild held items for it. This is the marker ticket 006 left here, with the meaning of `unsourced`. There is no `no-wild` status: no allowed source states that a game lacks wild held items, and `not-in-sources` is never "probably absent".
- **A curated table, `tables/held-item-coverage.json`**, has one row for every game in the games list. The status is not derived, so a source that drops a game fails the build instead of turning `present` into `not-in-sources` without notice. Each row has `game`, `status`, `source` (`pokeapi:pokemonitem` for `present`, `mechanics` for `absent`, and the sources checked for `not-in-sources`), `reason` (required unless `present`), optional `notes: { note, cite }[]`, and `added`.
- **Expected rows:** 24 `present` (the games with rows), 6 `absent` (red, blue, yellow, red-japan, green-japan, blue-japan) and 23 `not-in-sources` (gold, silver, crystal, both Let's Go games, sword, shield, the four Sword-Shield DLC games, brilliant-diamond, shining-pearl, legends-arceus, scarlet, violet, the four Scarlet-Violet DLC games, legends-za, mega-dimension, champions).
- **Colosseum and XD notes** state only what PokeAPI shows and cite PokeAPI `pokemonitem`: every row has rarity 100, and the source does not say whether the Pokémon are wild or snagged. No outside source is cited, since Bulbapedia is out of scope as a source.

### Build checks

1. Every game in the games list has exactly one coverage row.
2. Rows exist only for `present` games, and every `present` game has at least one row.
3. A game is `absent` exactly when its version group's mechanics `heldItems` is `absent`. A mismatch fails the build and names both files. Neither file overrides the other.
4. After crosswalk resolution, (forme, item, game) is unique, `rarity` is an integer from 1 to 100, and the rarities of one forme in one game sum to at most 100.
5. A held item that resolves to `drop` or `unresolved` fails the build. Today the build drops such rows without a word. Mapped items (`pretty-wing` to `pretty-feather`) are counted in the build report.
6. Rows on a PokeAPI Pokémon the crosswalk drops are allowed only when each (item, game, rarity) also sits on a kept forme of the same species. The build report counts them. Any other dropped row fails the build. Today the six Minior colours pass.

**Excluded:** a version group key or a per-group exception list; a separate per-game file or an item-side index as the stored shape; the history overlay `unsourced` list (held items are not a history field); a status derived from rows; a `no-wild` status; dropping the Colosseum and XD rows or giving them their own field; renaming the field to `wildHeldItems`; pinning rarity to the set {1, 5, 50, 100}; Bulbapedia or hand-filled rows for the 23 games.

### Gaps

[gaps.md](../assets/gaps.md) gains one row naming the 23 `not-in-sources` games. It supersedes the two older wild held items rows, which count Gen 1 (a mechanic absence, not a gap) and miss Champions and the DLC games. The older rows stay in place until [Write the final gap report](./014-final-gap-report.md) drops them.

### Left to other tickets

- [Choose the storage layout for history](./010-storage-and-schema-version.md): where `heldItemCoverage` sits physically.
- [Prototype asking the client about a game](./011-client-api-for-games.md): how a client asks what a forme holds in a game, and any item-to-formes index.
- [Define validation and release checks](./012-validation-and-release-checks.md): the six build checks above join its list.

Timing: wall 8m, active 8m, user 0s, wait 0s, blocked 0s | grill 5m, implement 31s, audit 1m (3 rounds) | tools 69 (8 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 142k | cost $3.05 opus-5-5 + $0.12 sonnet-5-5 + $0.01 haiku-5-5
