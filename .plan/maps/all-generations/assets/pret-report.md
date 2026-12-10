# pret disassemblies integration report

Sources: five pret repositories, each fetched on 2026-12-09 with a blobless depth-1 `git fetch` and a sparse checkout into a clean directory, and read as untrusted data. Branch `wayfinder/pret`, stacked on `wayfinder/xd-code`. This is step 4 of 4 of the raw game data sources that [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) allows.

## Pins

| Repository | Commit | `README.md` sha256 |
|---|---|---|
| pret/pokered | `1982c0c7c5fee5ce28c6e3406cca1f4dc6b2b9c7` | `84a3c89fc54d7e5bedf8f2c8b61a6c4a9efccde611de2235f626dc43c347d243` |
| pret/pokegold | `5141f8d2348550609e7a9d181fb4c82007254805` | `3eea4c3d473423751b7b173cacef300fe1b418fbd8572e1d2a097d7447aafaf2` |
| pret/pokecrystal | `96e5274b540c3b7f82be6622c18b6c419ea81f72` | `94ef6e9d391b4d65c2f3f1d8c39aee7350a9b17ea062a824c01d8b19ceba6298` |
| pret/pokeemerald | `6794a61d4d2d1efdc5a8002bd0fd05ac2a06f516` | `5ed60cb1aaa9ec6f7c01bea7f166a8208d287799d566dec550d2ed5d067426dd` |
| pret/pokefirered | `ce6406d8c2eaf46d543c8a2606de0c3cb1951982` | `ab59004406fa7c682aed5f7d034e527ac9b9c8cf4a0257920b1340bc25e99f3d` |

Not read: pokeyellow, pokeruby, pokesapphire and every other pret repository, which ADR 0005 does not approve.

## Licence

None of the five repositories has a licence file at the pinned commit: no `LICENSE`, `COPYING` or `NOTICE` in the root, and no README names a term. The pokeemerald and pokefirered trees carry licence files in `tools/` only, which are not read. With no licence there is no grant, and the check found no restriction on the data either: the files read are tables of numeric facts (stats, ids, chances) in assembly and C, and they read as facts. ADR 0005's treatment applies: pkdex reads numeric facts about game behaviour and nothing else.

- No pret code and no pret file is copied, shipped or kept. The source cache holds a numbers-only extract. Names, comments, labels and text are never read into it.
- The README hashes are the evidence of what each repository said about licence when it was read. The build fails if a pinned commit or a README hash changes.
- `NOTICE` and `LICENSE-DATA` say the same in plain words. This is not legal advice.

## What the source holds

| Game | Files read | What pkdex reads |
|---|---|---|
| Red and Blue (pokered) | base stats for 151 species, species constants | base stats (Special as one value), two types, catch rate, base experience, growth rate. |
| Gold and Silver (pokegold) | base stats for 251, the `BASE_HAPPINESS` constant, the wild held-item roll | the above plus Special Attack and Special Defense, two item slots, gender ratio, hatch cycles, two egg groups, and the engine's chances. |
| Crystal (pokecrystal) | the same files | the same. The table equals Gold's row for row. |
| Emerald (pokeemerald) | `species_info` for 386 species, `include/constants` | stats, types, catch rate, base experience, EV yield, two item slots, gender ratio, hatch cycles, friendship, growth rate, two egg groups, two abilities. |
| FireRed and LeafGreen (pokefirered) | the same | the same. |

Facts about the encoding, each checked before use:

- Each table is read into national order by the committed forme map. Deoxys in Emerald and FireRed is one record (Normal forme numbers) and is listed unread rather than applied to its other formes.
- The unlabelled bytes in the Generation 2 record (100 and 5) are constants, not friendship. Base friendship is the engine constant `BASE_HAPPINESS = 70`, which applies to every species.
- Generation 3 ability numbers are the game's own (Air Lock is 77). PKHeX's numbers differ from 76 up. The ids come from `tables/pret-abilities.json`, the same table as for XD.
- The Generation 2 wild held item rule is read from the battle code, not assumed: 75% none, 23% Item 1, 2% Item 2, and 25% for Item 1 when both slots hold the same item. Generation 3 is 50% for Item 1 and 5% for Item 2, and 100% when both slots are the same.

## What pret holds that PKHeX does not

- Generation 2 base friendship. PKHeX's Generation 2 tables carry the byte unlabelled, and the engine constant is the only statement of the value.
- Wild held items for Gold, Silver and Crystal, with the chances. PokeAPI has no rows for the three games.
- The Generation 2 and 3 held-item chances as engine rules, which a table of item ids cannot give.

It also holds moves, level-up learnsets, evolutions, TMs, encounters and trainers. These are not read. ADR 0005 leaves PokeAPI and `@pkmn` in charge of them, and the sample comparison below shows they agree.

## Mapping

Three committed id maps, with the build checks `pret:forme-map` and `pret:item-map` (run in the `pret-check` step):

- `tables/pret-formes.json`: 386 default formes to national numbers, checked against the PKHeX map, plus Deoxys listed unread for Emerald and FireRed.
- `tables/pret-items.json`: each game's item number to a pkdex item id (Gold 29, Crystal 29, Emerald 46, FireRed 45), and the item number 152 (Berserk Gene, Mewtwo's second slot) listed unmapped. pkdex has no item for it, so the slot gives no row.
- `tables/pret-abilities.json`: the game's ability numbers to ability ids, as for XD.

An item number with no id and no listing fails the check.

## Field mapping

| Field | Source | Result |
|---|---|---|
| species and forme: types, base stats, catch rate, growth rate, base experience, gender ratio, hatch cycles, egg groups, EV yield, abilities | all five tables | Agree with PKHeX in every compared value (24,976 values, no disagreement). No overlay change and no conflict. |
| species: base friendship, Gold, Silver and Crystal | `BASE_HAPPINESS` | 360 new history overlays (180 species in `gold-silver` and in `crystal`) where the snapshot differs from 70. Fills a value the species history lacked. |
| species: base friendship, Emerald, FireRed, LeafGreen | the Generation 3 tables | Agree with PKHeX (385 species in each of two groups). |
| forme: `heldItems`, Gold, Silver, Crystal | the base data and the roll rule | 70 rows per game on 60 formes (210 rows in all). New. |
| forme: `heldItems`, Emerald, FireRed, LeafGreen | the Generation 3 tables | Agree with PokeAPI row for row (no disagreement). Not written: PokeAPI's rows stay. |

## Held item coverage

`tables/held-item-coverage.json`: Gold, Silver and Crystal change from `not-in-sources` to `present` with `source: pret:base-stats`. The note records the chances and the one-off battles. Snorlax, Ho-Oh and Lugia force Item 1, so their rows carry the general chance. Mewtwo's Berserk Gene gives no row because pkdex has no such item. The totals go from 24 present, 6 absent and 23 not in sources to 27 present, 6 absent and 20 not in sources, over 53 games.

## Before and after (build report `missing`)

`no-source` stays at 10,586 (XD ticket's end). `did-not-exist` (21,870) and `none-in-this-game` (5,793) are unchanged. The fill does not move this number because the values pret supplies were never `no-source` markers: Generation 2 friendship was a snapshot value with no history, and the three held-item games were coverage entries (`not-in-sources`), not field markers. The three coverage entries are the change that shows: 23 `not-in-sources` become 20.

## Agreement with PokeAPI, `@pkmn` and PKHeX

Against PKHeX (every value the tables share, from the committed fixtures):

| Table | Values compared | Agree |
|---|---|---|
| Red and Blue (types, stats, catch rate, growth rate, base experience) | 1,510 | 1,510 |
| Gold (adds gender ratio, hatch cycles, egg groups) | 3,263 | 3,263 |
| Crystal | 3,263 | 3,263 |
| Emerald (adds friendship, EV yield, abilities) | 8,470 | 8,470 |
| FireRed and LeafGreen (one table) | 8,470 | 8,470 |
| Total | 24,976 | 24,976 (100%) |

Against PokeAPI: every Generation 3 held-item row pret gives equals PokeAPI's row for the same forme, game, item and rarity. The gate would fail the build on one difference.

Sample against `@pkmn` Generation 1 and 2 data (moves, evolutions and level-up learnsets, run once outside the build, not stored):

| Comparison | Values | Agree |
|---|---|---|
| pokered moves (power, type, accuracy, PP) | 660 | 655 (99.2%) |
| pokecrystal and pokegold moves | 1,004 each | 984 each (98.0%) |
| pokecrystal level-up learnsets | 2,239 | 2,196 (98.1%) |
| pokegold level-up learnsets | 2,239 | 2,188 (97.7%) |
| pokered level-up learnsets (Nidoran rows excluded as name artefacts) | 823 | 725 (88.1%, see below) |

The differences in this sample are encoding conventions and later-generation data, not conflicting numbers:

- Moves: pret writes power 1 for variable-power moves and the fixed-damage moves where `@pkmn` writes 0 (Counter, Flail, Return, Present, Super Fang, Psywave, Dragon Rage 40 and Sonic Boom 20 are the other way), and a move's type written as a constant (`Curse`, `Bide`) with no `@pkmn` type string.
- Learnsets: spelling variants (`faint attack` and `feint attack`, `vice grip` and `vise grip`). Gold and Crystal differ from each other in a few rows, and `@pkmn` merges them (Magneton Swift at 35, Dugtrio Tri Attack, Cloyster Spikes).
- The Generation 1 sample is the loosest. `@pkmn` lists some level-1 and TM-era moves that pokered keeps in a separate structure, which accounts for the rest.
- Evolutions: `@pkmn` lists later-generation evolutions (Rhydon to Rhyperior, Lickitung to Lickilicky, Primeape, Magneton, Alolan Raichu, Alolan Exeggutor). Generation 1 and 2 evolutions otherwise match.

No value from this sample is applied. The encounter tables were not compared: they were not read.

## Conflicts

None. pret and PKHeX agree on every value they share, and pret agrees with PokeAPI on the Generation 3 held items. `exceptions/history-conflicts.json` has no new entry, and the gate holds no stale one.

## Open

- Moves, learnsets, evolutions and encounters are in the repositories and are not read. Each is a decision for a later ticket, and the sample above suggests they would mostly agree with what the build has.
- Deoxys in Emerald and FireRed is read only for its Normal forme numbers and listed unread. PKHeX gives the formes.
- Generation 1 has no held items, friendship or gender data in pokered. Nothing is filled there.
- Berserk Gene has no pkdex item, so Mewtwo's Item 2 slot gives no row in Gold, Silver and Crystal.
- The wild held-item chances for the three Generation 2 games are the engine's effective chances. The in-game one-off battles (Snorlax, Ho-Oh, Lugia) carry the general chance on their row.
- Pokemon Yellow, Ruby and Sapphire are not approved sources, so those games stay as they were.

## Checks run

`bun test tests` (1,310 tests), `bunx tsc --noEmit`, `bun run docs:check` and the offline build (`bun run scripts/index.ts --offline`, 12,002 files, zero errors) all pass on the branch.
