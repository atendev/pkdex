# Mega Dimension and the Z-A learnsets: findings

Measured 2026-12-06 against PokeAPI `master` at commit `5787c890a4d0650e4c624bf1d17e5e7286b4500c`, CSV files `version_groups.csv`, `machines.csv` and `pokemon_moves.csv`.

## PokeAPI rows

| Group | id | Learnset rows | Machines |
| --- | --- | --- | --- |
| `legends-za` | 30 | 23,776 | 160 (TM1 to TM160) |
| `mega-dimension` | 31 | 0 | 53 (TM108 to TM160) |
| `the-isle-of-armor` | | 0 | 0 |
| `the-crown-tundra` | | 0 | 0 |
| `the-teal-mask` | 26 | 0 | 35 |
| `the-indigo-disk` | | 0 | 133 |

- All 53 `mega-dimension` machines are in `legends-za` with the same machine number, item and move. `comm` of the two (number, item, move) lists leaves 0 lines unique to `mega-dimension`.
- So a `legends-za` learnset's machine rows already resolve every Mega Dimension TM from the `legends-za` machine table.

## What the other sources say

- [Fortelle findings](./058-fortelle-learnsets.md): Fortelle reads the game ROMs and has one Z-A table per patch. 2.0.0 (Mega Dimension) has no DLC split, and the same holds for Sword/Shield (1.3.0) and Scarlet/Violet (3.0.0). PokeAPI `legends-za` already holds the 2.0.0 data.
- [Full learnset fetch](../../pkdex-rebuild/assets/005-full-learnset-fetch.md): the five DLC groups have no PokeAPI rows, and DLC learnsets are filed under the base game.
- [Settle where Z-A learnsets come from](../tickets/036-za-learnset-source.md): all 132 Hyperspace species have `legends-za` learnsets.

## What pkdex does today

- `scripts/presence/build.ts` `DLC_BASE` maps each DLC group to its base game. DLC rosters are byte-equal to the base game's (check 29).
- `src/learnsets.ts` `pickGroup`: an explicit group never falls back. `learnsets.get(forme, { versionGroup: 'mega-dimension' })` finds no `mega-dimension` key in the forme's file and returns no records. `moves.learners` does the same.
- Spec section 6 gives Mega Dimension a learnset gap row. Section 11 says a `mega-dimension` view has no learnsets of its own. The other four DLC groups get no gap row, and their views also return nothing.

## The other DLC machine tables

| Group | Machines | Numbers | Not in the base game's table |
| --- | --- | --- | --- |
| `scarlet-violet` | 229 | TM1 to TM229 | |
| `the-teal-mask` | 35 | TM67 to TM201 | 0 |
| `the-indigo-disk` | 133 | TM2 to TM229 | 0 |
| `mega-dimension` | 53 | TM108 to TM160 | 0 (against `legends-za`) |

Every DLC machine (number, item, move) is in its base game's table, so a learnset machine row read from the base game gets the same TM item either way.
