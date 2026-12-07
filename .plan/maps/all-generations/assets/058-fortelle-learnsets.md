# Fortelle/pokemon-learnsets as a learnset source

Checked 2026-12-06. Fortelle at `79351bc`. PokeAPI CSVs from `PokeAPI/pokeapi` at `5787c89` (the hash in `manifests/source-manifest.json`).

## Recommendation

**Use it as a check only, by hand.** Do not add it to the build or ship any of its data. No grilling ticket to change source authority follows. One separate grilling ticket is surfaced, on whether `mega-dimension` should serve the Z-A learnsets (see Z-A and Mega Dimension below).

- It has no license.
- Where both have rows, it agrees with PokeAPI almost everywhere, so it would add little.
- The little it adds (Z-A alpha moves, Pokéwalker moves) cannot ship without permission.

## Coverage

`dist/` holds 23 files: Red/Green, Yellow, Gold/Silver, Crystal, Ruby/Sapphire, FireRed/LeafGreen, Emerald, XD, Diamond/Pearl, Platinum, HeartGold/SoulSilver, Black/White, B2W2, X/Y, ORAS, Sun/Moon, USUM, Let's Go, Sword/Shield, BDSP, Legends: Arceus, Scarlet/Violet, Legends: Z-A.

| Fortelle file | pkdex version group |
|---|---|
| `redgreen` | `red-blue` (the ROM named is Japanese Red, so also `red-green-japan`) |
| `yellow` | `yellow` |
| `goldsilver`, `crystal` | `gold-silver`, `crystal` |
| `rubysapphire`, `emerald`, `fireredleafgreen` | `ruby-sapphire`, `emerald`, `firered-leafgreen` |
| `raw/colosseum`, `galeofdarkness` | `colosseum`, `xd` |
| `diamondpearl`, `platinum`, `heartgoldsoulsilver` | `diamond-pearl`, `platinum`, `heartgold-soulsilver` |
| `blackwhite`, `black2white2` | `black-white`, `black-2-white-2` |
| `xy`, `omegarubyalphasapphire` | `x-y`, `omega-ruby-alpha-sapphire` |
| `sunmoon`, `ultrasunultramoon`, `letsgopikachueevee` | `sun-moon`, `ultra-sun-ultra-moon`, `lets-go-pikachu-lets-go-eevee` |
| `swordshield` | `sword-shield`, with `the-isle-of-armor` and `the-crown-tundra` content merged in |
| `brilliantdiamondshiningpearl`, `legendsarceus` | `brilliant-diamond-shining-pearl`, `legends-arceus` |
| `scarletviolet` | `scarlet-violet`, with `the-teal-mask` and `the-indigo-disk` content merged in |
| `legendsza` | `legends-za`, with `mega-dimension` content merged in |

No file for `blue-japan` or `champions`.

- Side games: XD, Let's Go, BDSP, Legends: Arceus, Z-A. Colosseum is in `raw/` only (level-up, TM, egg), not built.
- No Champions. No separate DLC groups: Sword/Shield is built from patch 1.3.0, Scarlet/Violet from 3.0.0, Z-A from 2.0.0 (Mega Dimension). Older patches stay in `raw/`.
- No separate Japanese Blue. The README calls the Red/Green file `redblue`; the file is `redgreen`.
- Also in `raw/`: an ORAS demo table and a Legends: Arceus `levelup_dummy`.

Methods: level-up (with `master_level` in Legends: Arceus and Z-A), evolution, tm, tr, egg, tutor, reminder, special (form moves and the like), zmove, oyabun (Z-A alpha), pokewalker, XD purification and two Mew tables. No event moves. Coverage and methods come from the full file list of `raw/` and `dist/` and from `index.json`, which names every method file built; none is a Champions or event table.

## Format and keys

- `raw/<game>/<method>.txt`: one line per forme, `dex.form<TAB>move[:value[:value2]],...`.
- `dist/<game>.json`: an array of `{pokemon, form, moves: [{move, method, level?, master_level?, item?, original_move?}]}`. `.scripts/build.py` also copies in pre-evolution and other-form moves; copied rows carry their own `pokemon` key. Drop those to get a forme's own rows.
- **Moves:** the in-game move number, which equals PokeAPI's move `id`. No unknown number turned up in the compared rows (level-up, evolution, TM, TR, egg, tutor, reminder, on mapped formes); other methods and unmapped formes were not checked. pkdex `MoveId` is a slug, so the join goes through the PokeAPI ID.
- **Species:** National Dex number.
- **Formes:** the game's form index, not an ID. Mapping it to the *n*th PokeAPI `pokemon_forms` row by `form_order`, with Gigantamax and totem rows skipped, matched most formes. It fails for some (Pikachu caps and a handful per game in Sun/Moon, USUM, Let's Go, Sword/Shield, Legends: Arceus and Scarlet/Violet). A real import would need its own forme table on top of pkdex's crosswalk.

**Path to pkdex IDs.** pkdex resolves PokeAPI row names through `resolveRow` (`scripts/ids/crosswalk.ts`): an exact ID match, else a `crosswalk/crosswalk.json` entry. So a Fortelle row would map in two steps:

- `(dex, form)` to a PokeAPI `pokemon` row (`dex` is the row ID for form 0; other forms by the forme table above), then that row's name through `resolveRow` to a `FormeId` (for example `deoxys-normal` maps to `deoxys`). The species is the pkdex species whose `num` is that National Dex number.
- Move number to the PokeAPI `move` row, then its name through `resolveRow` to a `MoveId`.

This path was read from the code, not run on Fortelle data.

## License and provenance

- No `LICENSE` file, no license text in the README, and GitHub reports `license: null`. With no license, default copyright applies: pkdex has no permission to redistribute it. GitHub's terms allow viewing and forking on GitHub, not shipping it in a package.
- The README names its sources as game ROMs (Japanese up to B2W2, then unspecified region) with release dates and patch versions. It names no extraction tool. The underlying game data belongs to the rights holders in any case.
- Whether PokeAPI and Fortelle share an upstream is **unverified**. The near-exact agreement means it should not be counted as an independent confirmation.

## Update pace

70 commits from 2020 to January 2026, all by one author or the build bot. Updates follow game releases and patches: SV 3.0.0 (May 2024), Z-A 1.0.0 (October 2025), Z-A 2.0.0 (January 2026). Last push 2026-01-27. It is maintained per release, not often. One issue ever, closed.

## Comparison with PokeAPI

Method: each forme's own Fortelle rows against `pokemon_moves.csv`, joined on forme, move and method, over formes both sides have. DLC groups are merged into the base game. This compares upstream PokeAPI, not pkdex's built files, which apply their own rules on top. Scripts: [058-fortelle-scripts](./058-fortelle-scripts/).

**Same on every compared row** (level-up with levels, machine, egg, tutor, reminder, where the game has them): Red/Green, Yellow, Gold/Silver, Crystal, Ruby/Sapphire, FireRed/LeafGreen, Emerald, Diamond/Pearl, Platinum, HeartGold/SoulSilver, Sword/Shield, Legends: Arceus. These games still differ in formes (PokeAPI has three Deoxys formes in Gen 3 and 4 that did not map) and in the extra methods below.

**Differences:**

| Game | Difference |
|---|---|
| XD | Fortelle has 973 egg rows, the same count as Ruby/Sapphire. XD has no breeding. PokeAPI has 6 more Mew tutor rows, which Fortelle keeps in its Mew tables. Level-up, machine and the 332 purification rows match. |
| Colosseum (`raw/`) | Level-up (3673) and TM (8927) rows match for base formes. Same 973 egg rows. |
| Black/White to X/Y, ORAS | PokeAPI has egg rows on some alternate formes (megas, Castform) where Fortelle only copies them from another forme. A few Relic Song and Secret Sword tutor rows are `special` in Fortelle. |
| ORAS | Fortelle lists 1032 extra tutor rows, mostly Sleep Talk (790), Dark Pulse and Roost. PokeAPI has these moves as machines. Which is right was not checked. |
| Sun/Moon, USUM | PokeAPI has 5 or 6 more tutor rows (Relic Song, Secret Sword, Volt Tackle). |
| Let's Go | PokeAPI has the 8 partner Eevee tutor moves. Fortelle does not. |
| BDSP | PokeAPI has 136 more level-1 rows (base formes). Delcatty has 3 in Fortelle and 17 in PokeAPI. Which is right was not checked. |
| Scarlet/Violet | 4 egg rows only in Fortelle, 2 only in PokeAPI. |
| Z-A | See below. |

### Z-A and Mega Dimension

- PokeAPI `legends-za` **already holds the 2.0.0 data**. All 130 species new in 2.0.0 are there. For base formes, the 11157 TM rows that carry a TM number in Fortelle 2.0.0 are exactly PokeAPI's machine rows, over 160 TMs. 1.0.0 has 107.
- Mastery levels equal PokeAPI's `enhancement_level` on all 4718 compared rows (base formes only; Legends: Arceus mastery levels were not checked).
- 193 rows that Fortelle calls level-up are `reminder` in PokeAPI.
- Fortelle's `tm` file also lists moves with no TM number (4350 over all formes), nearly all of which PokeAPI has under another method. Its built `dist/` calls them `tm`, which would mislead an importer.
- Fortelle has no `mega-dimension` split either. It does keep 1.0.0, so a base-game-only table could be derived: from 1.0.0 to 2.0.0, 29 formes changed level-up rows and 191 formes are new. The map ships each game's final patch only, so this is out of scope.

### What Fortelle has that PokeAPI does not

- Z-A alpha (`oyabun`) moves, 593 formes.
- HeartGold/SoulSilver Pokéwalker moves, 648 rows.
- Z-Move upgrade pairs in Sun/Moon and USUM, and `special` form-move tables.
- Egg tables for Colosseum and XD, which have no breeding.
- Older patch tables for Sword/Shield, Scarlet/Violet and Z-A (out of scope).

The first two are now rows in [gaps.md](./gaps.md).

## Not checked

- pkdex's built learnset files. `@pkmn` learnsets against Fortelle.
- Which side is right for the ORAS and BDSP differences.
- Fortelle's `special` tables against PokeAPI's `form-change`, `zygarde-cube` and `light-ball-egg` methods.
- Legends: Arceus mastery levels, and Z-A mastery levels on alternate formes.
- Old patch tables for Sword/Shield and Scarlet/Violet.
