# Legends: Z-A datamine integration report

Source: projectpokemon/za-textport, release 2.0.2, commit `0eb14d75de5282f33b783854e1a5aca8c168d83c` (2026-04-22). Fetched 2026-12-09 into a clean directory, read as untrusted data.

## Licence

`LICENSE` at the repository root is MIT, "Copyright (c) 2025 Kurt", sha256 `fa9752faf13f9b30cccf71d0a80e4e897ace013d1653ca61a6e5d04c9ba96cf7`. No file of the data folders carries a separate licence. The MIT text covers the repository's own work, which is the dump layout and tooling. It does not clear the game's rights, which belong to Nintendo, Creatures Inc., GAME FREAK inc. and The Pokémon Company, as [NOTICE](../../../../NOTICE) already says for every source. pkdex therefore reads numbers and ids only and ships no text of the dump.

## What the dump holds

- `Raw/personal_array.json`: 514 rows with `IsPresentInGame` true, keyed by `Info.SpeciesNational` and `Info.Form`. Fields read: `Type1`, `Type2`, `Ability1`, `Ability2`, `AbilityH`, `EggGroup1`, `EggGroup2`, `EVYield`, `Base`, `Info.DebutVersion`.
- `Raw/personal_waza_param_array.json`: the Z-A move table. One base row (`ExtentionType` 0) per move. Fields read: `WazaID`, `Type`, `Power`, `CriticalRank`, `HpRecoverRatio`, `DamageDrainRatio`, `DamageRecoverRatio`. It has no accuracy or PP field.
- `Raw/waza_array.json`: `CanUseMove` marks the 340 usable moves. It also has accuracy and PP, but it is an earlier game's table, so those are not read.
- `Raw/item_data.json` and `Raw/tokusei_array.json` were inspected and not read (see Left open).

## Answers to the verification questions

- Mega Dimension: the dump has one Pokémon table and one move table, with no marker for the DLC. Its 514 formes are the roster both Z-A groups list, so `legends-za` and `mega-dimension` resolve identically.
- Mega formes: `Info.DebutVersion` 52 marks a Mega new to Z-A. Their rows hold real `Base` and `EVYield` values and are read for those. Their `Ability1`, `Ability2` and `AbilityH` repeat the base species' slots, so they are not read (37 formes). `BaseEXPAddend` is an addend to a base experience value, not the value, so `baseExperience` stays `no-source` (49 formes).
- Species ids: `tables/za-textport-formes.json` maps all 514 roster formes to a national number and form index, with none unmapped. A test and a build check (`za-textport:forme-map`) fail on a new or unmatched row.

## Field mapping

| pkdex field | Dump field | Result |
|---|---|---|
| `forme.abilities` (history) | `Ability1`, `Ability2`, `AbilityH` through the ability number table | Filled for 477 of the 514 formes in each Z-A group |
| `forme.hiddenAbilityUnreleased` | none | The dump has a hidden slot, not whether the game hands it out: `no-source` where a hidden slot exists, 343 formes |
| `forme.evYield` | `EVYield` | Filled in both groups, and at top level for the 49 Z-A Megas PokeAPI has no row for (53 to 4 top-level `no-source`) |
| `forme.baseExperience` | `BaseEXPAddend` | Not read |
| `species.eggGroups` | `EggGroup1`, `EggGroup2` | Filled in both groups |
| `move.type`, `power`, `critRatio` | `Type`, `Power`, `CriticalRank` | Filled. Power 0 or 1 is no fixed power and is left out. A crit rank above 2 has no ratio, so 2 moves stay `no-source` |
| `move.heal`, `drain`, `recoil` | `HpRecoverRatio`, `DamageDrainRatio`, `DamageRecoverRatio` | Filled as fractions in lowest terms |
| `move.accuracy`, `pp` | none in the Z-A table | `no-source`, 339 per group |
| `item.price` | `item_data.json` `Price` | Not read |
| Meditite and Medicham Attack | `Base` | 56 and 84, replacing the `no-source` marker |
| Growth type | `Type` | Grass |

## Before and after (build report `missing`)

| Area | Field | Before | After |
|---|---|---|---|
| Legends: Z-A, Mega Dimension (each) | `forme.abilities` | 514 | 0 |
| | `forme.baseStats` | 2 | 0 |
| | `forme.evYield` | 465 | 0 |
| | `forme.hiddenAbilityUnreleased` | 514 | 343 |
| | `species.eggGroups` | 364 | 0 |
| | `move.power`, `drain`, `heal`, `recoil` | 339 each | 0 |
| | `move.critRatio` | 339 | 2 |
| | `move.type` | 1 | 0 |
| | `move.accuracy`, `pp`, and effect structure | 339 each | 339 each |
| Top level | `forme.evYield` | 53 | 4 (the Ogerpon Terastal formes) |
| All | `no-source` total | 18,524 | 12,055 |

## Disagreements with PokeAPI and `@pkmn`

The build compares the dump with every other source for each field it reads and fails on a disagreement. Two cases needed an entry in `exceptions/history-conflicts.json`, both for the top-level Attack of `starmie-mega`: the dump and the pinned `gen9legends` mod give 140 and PokeAPI gives 100. The dump wins under ticket 004 rule 10, and the snapshot keeps PokeAPI's value. No other base stat, type, ability, egg group, effort yield or move value disagrees. The 5 base stat differences from the snapshot are meditite (Attack 56), medicham (84), medicham-mega (140), mawile-mega (147) and starmie-mega (140), and each ships as a Z-A overlay.

For item `price`, 12 items have both a pkdex buy price and a dump `Price` in Z-A, and all 12 agree. In the dump Great Ball is 300 and Ultra Ball is 600, which matches PokeAPI's Z-A rows.

## Judgement calls

- Egg groups: the mechanics table lists breeding for Z-A as `not-in-sources`, and the build normally writes a marker for that. The dump holds an egg group row for every forme, so the row stands for the field in the Z-A groups.
- Mechanics cells: abilities, hiddenAbilities and effortYield for both groups changed from `not-in-sources` to `present` with source `za-textport` and a proof of each in `scripts/checks/mechanics.ts`.
- The 49 `forme:*:evYield` entries of `exceptions/absent-fields.json` were removed, and the 49 `baseExperience` entries have a new reason.

## Left open

- Move `accuracy` and `pp` for both Z-A groups: the Z-A table has neither. Closing source: a Z-A move table with them.
- Item `price` for `tm01`, `tm02` and 12 balls in Mega Dimension (16 values): the dump's `Price` is a buy price with no sell price, and TM prices are 0 there. Filling only the buy half or inferring the sell price was not done.
- `hiddenAbilityUnreleased` for 343 formes per group.
- Ability slots of the 37 new Z-A Megas, `baseExperience` of the 49 Z-A Megas.
- Move effect structure (`ailments`, `multihit`, `ohko`, `statChanges`, text) for the 339 Z-A moves.
