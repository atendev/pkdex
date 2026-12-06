# 046 Luster Purge power: Generations 5 to 7 research

Question: is there an independent source (not Pokemon Showdown / @pkmn, not PokeAPI / veekun, not a fan hack) that shows Luster Purge's in-game power in Gen 5 (Black/White, Black 2/White 2), Gen 6 (X/Y, Omega Ruby/Alpha Sapphire) or Gen 7 (Sun/Moon, Ultra Sun/Ultra Moon)? And did it change to 95 only in Scarlet/Violet?

## Answer

There is no decompilation for Generations 5 to 7. `veekun/pokedex`, the project PokeAPI's CSVs descend from, is a usable check: it holds 70, and its history shows game rips. Support is uneven by version group (section 0). The first pass excluded veekun as a source; the main thread re-opened that and added sections 0 and 0b.

## 0. veekun/pokedex (checked by the main thread, full clone)

HEAD `cc483e1877f22b8c19ac27ec0ff5fafd09c5cd5b` (2021-06-22): `pokedex/data/csv/moves.csv` row 295 power 70; `move_changelog.csv` has no row for 295.

| Version group | Commit | What it shows | Strength |
|---|---|---|---|
| Black/White | `cb5276773b22` (2012-01-19) "Rerip B/W power, accuracy, and PP for all moves" | changes 1 power (Feint), leaves 295 at 70 | direct |
| Black 2/White 2 | none (the B/W rip predates the games) | only that veekun records no change | weak |
| X/Y | `c13ba0e58a68` (2014-05-19) "Rerip move stats" | after two Showdown syncs, changes no power; 295 stays 70 | direct |
| ORAS | `b11110486992` (2015-08-08) "ORAS move names/stats" | modifies only new-move rows, so it says nothing about 295 | weak |
| Sun/Moon | `15c2cb486b18` (2017-07-11) "Add SUMO moves", made by `698a2115390d` `scripts/sumo-yaml-to-db.py` | the script upserts every move's power from the game-extracted `moves.yaml` and logs changed fields; old rows change (Tackle 40, Leech Life 80), 295 stays 70 | direct |
| Ultra Sun/Ultra Moon | `45f43231e32d` (2017-11-25) | adds 9 move rows, changes none | weak |

Independence from Showdown: `3fbe98c` and `4f47c48` (2013-11 and 2014-01) synced veekun move stats from Showdown. Neither changed row 295, whose 70 is older (the row is unchanged since at least 2011). The B/W rip predates both syncs. The ORAS and Sun/Moon commits follow them.

Sun/Moon pipeline: `698a2115390d` (2017-07-11 17:04 -0700, on the `yaml` branch) adds the move section of the importer, which reads `moves.yaml` and sets `power=sumo_move.power` for each move. The CSV commit `15c2cb48` followed 23 minutes later. The extractor commits `3d296ff7` and `956ba7a` are on the same branch; the dumped YAML is not committed. The link from script run to CSV commit is inferred from content and timing.

Limits: for B/W and X/Y no rip script was read, and "rip" rests on commit messages and their diffs.

## 0b. Where PokeAPI's 95 comes from

PokeAPI/pokeapi commit `e5b310eacef778cf7e36544656b1ed4f279ad923` (2023-12-17, "Change power of Luster Purge and Mist Ball", parent `6f6b752d`) edits only `moves.csv`, 70 to 95 for both. Mist Ball later has a changelog row `296,25,,70` (70 before Scarlet/Violet, read at the pin `5787c890`). Luster Purge has none there. So PokeAPI's pre-Scarlet/Violet 95 is a missing changelog row, not a recorded value.

## 1. Verified primary sources (pinned, fetched with `gh api`)

| Game | Repo | Pinned commit | File | Stored value | Notes |
|---|---|---|---|---|---|
| FireRed / LeafGreen (Gen 3) | pret/pokefirered | `ce6406d8c2eaf46d543c8a2606de0c3cb1951982` | `src/data/battle_moves.h`, entry `[MOVE_LUSTER_PURGE]` (line ~3838) | `.power = 70` | Real decompilation. Accuracy 100, PP 5, 50% Sp. Def down. Covers Gen 3 only. |
| Platinum (Gen 4) | pret/pokeplatinum | `79f40c44924565dc1e88a498db9728f633dabe01` | `res/moves/luster_purge/data.json` | `"power": 70` | Real decompilation data (JSON). Gen 4 only, not Gen 5 to 7. |
| HeartGold / SoulSilver (Gen 4) | pret/pokeheartgold | `1bb969ba758933a0bc319bbf4017ea0a2ffda588` | `files/poketool/waza/waza_tbl.narc` | not read | The path exists at this commit. The file is a binary NARC, so I did not parse the value. Gen 4 only. The repo's conflict entry cites this path with value 70. That is unverified here. |

Note: the conflict entry for HeartGold/SoulSilver cites pokeplatinum as evidence. That is Gen 4 and does not reach Gen 5 to 7.

## 2. First-pass search for decompilations and dumps (before section 0)

- **Gen 5 (Black/White, Black 2/White 2): nothing.** There is no pret-style Black/White decompilation repo in GitHub search results. TCRF (secondary) says the Black/White source code leaked in October 2024. That leak is not a pinned, citable repo, and I did not locate a move table in it. Gen 5 remains an open gap.
- **Gen 6 (X/Y, ORAS): nothing.** No decompilation or game dump was found. GitHub code search for `luster purge` and `luster_purge` in `kwsch/pkNX`, `Kaphotics/pk3DS` and `kwsch/PKHeX` returned no move-power data. The only PKHeX hit is `PKHeX.Core/Resources/text/other/en/text_Moves_en.txt`, which holds move names, not power. pkNX has no committed Gen 6 move-table text. Gap.
- **Gen 7 (Sun/Moon, USUM): nothing.** Same searches, same result. Gap.

Other hits, all rejected as not game-derived:
- `MrArnaudMichel/Projet_Pokemon`, `assets/json/moves/luster_purge.json`: id 295, power 70. This is a Python fan game. Provenance of its values is unknown, so it is not evidence.
- `pvpoke/pvpoke` `src/data/gamemaster/moves.json`: Pokemon GO game master, not a main-series dump. Not checked further.

## 3. What PokeAPI holds at the pin

Checked at PokeAPI commit `5787c890a4d0650e4c624bf1d17e5e7286b4500c`:
- `data/v2/csv/moves.csv` row `295,luster-purge,3,14,95,5,100,0,10,3,73,50,4,9,22`. Power is 95, and generation_id is 3. This is the current base value for the move, applied as if it were the same in every generation.
- `data/v2/csv/move_changelog.csv` has 204 data rows and no row with move_id 295 (the string `luster` does not appear). So PokeAPI records no power change for Luster Purge, and cannot show the 70 values for Gen 3 to 8.

So the 95 is the current value, copied backward. It is not a Gen 5 to 7 measurement. PokeAPI's own description of the change is absent.

## 4. Secondary and official sources on the Scarlet/Violet change (labelled secondary)

- **Bulbapedia** (secondary, not citable under project rules): Luster Purge is 70 in Gens III to VIII and 95 in Scarlet/Violet. The change is tied to Version 3.0.0 by Bulbapedia's text. The page itself returned HTTP 403 to WebFetch. This statement came only from the search result snippet, not the full page. Luster Purge was unusable in Versions 1.0 to 2.0.2.
- **Serebii** (secondary): lists power 95, accuracy 100 for Scarlet/Violet, from the `attackdex-sv` page. Not fetched in full.
- **Official**: the Pokemon Company regional page for Version 3.0.0 (`https://sg.portal-pokemon.com/topics/_ver300`, released 14 December 2023) does not mention Luster Purge. Its feature adjustments only cover the Ogre Oustin' minigame. Its bug fixes cover Hospitality, Protosynthesis and Quark Drive. So the official Version 3.0.0 notes do not record the power change. Gap for the "only in Scarlet/Violet, in 3.0.0" claim.
- Existing repo note (`assets/002-version-group-history-sources.md`, line 84): Showdown's `gen9predlc` and `gen9dlc1` mods set Luster Purge to 70 and then 95. Excluded as a Showdown-only source.

## 5. Where I looked (no hit)

- GitHub: pret org repos (pokefirered, pokeplatinum, pokeheartgold confirmed as above); Black/White and Black 2/White 2 decomp search; pkNX, pk3DS and PKHeX code search for `luster purge` and `luster_purge`.
- Web search: Black/White decomp and waza table; pkNX/pk3DS Gen 6/7 move dumps; Scarlet/Violet patch notes.
- Official pages: Version 3.0.0 notes (sg.portal-pokemon.com). The ph.portal-pokemon.com URL returned 404.

## 6. Open gaps

1. No decompilation or committed game dump for Generations 5 to 7.
2. Black 2/White 2, Omega Ruby/Alpha Sapphire and Ultra Sun/Ultra Moon have no comparison of their own (section 0).
3. The Scarlet/Violet 95 was not confirmed from official or game-derived data. Not part of this ticket.
4. HeartGold NARC not parsed here (Gen 4).
5. veekun also holds 70 after `67d9e8a36` "Add Sword/Shield data" (2021-03-05); the Sword/Shield conflict reason still says Showdown alone, as ticket 004 words it. Not part of this ticket.
