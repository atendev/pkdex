# Simulator and competitive values

Research for [ticket 004](../tickets/004-simulator-values.md), measured 2026-12-27.

## Sources

| Short name | What | Licence |
|---|---|---|
| PS | [smogon/pokemon-showdown](https://github.com/smogon/pokemon-showdown) at `3d04c821` (2026-12-27). Read by static parsing only. | MIT (`LICENSE`) |
| dex | `@pkmn/dex` 0.11.2, the package pkdex builds from | MIT |
| sim | `@pkmn/sim` 0.11.2, already a dev dependency | MIT |

`dex` does not carry everything PS has. It drops ability `rating`, the non-type keys of the type chart and every function. Those need `sim` or PS. `sim` does not ship PS's full format list ([its README](https://github.com/pkmn/ps/tree/main/sim#formats)): I counted 206 named formats in `sim` against 346 in PS.

Counts are Gen 9. "Ship set" means without CAP (and without Custom for species). Sizes are compact JSON of `{id: value}`, not the size inside pkdex records.

## Answer in short

- Tiers, ability ratings, most flags and settings, CAP and Custom entries, and the type chart extras are plain data.
- Format lists are plain data. Legality itself is not: it is worked out by validator code.
- Variable power is code. Only placeholder or base numbers are plain.
- Tiers change about monthly, with bans in between. Format rules change several times a week.

## Tiers

| Field | Type | Explicit entries in PS `data/formats-data.ts` | Resolved by `dex`, ship set (1,416 species and formes) | Size |
|---|---|---|---|---|
| `tier` | string enum | 1,417 of 1,431 | 1,416 present | 27 KB |
| `doublesTier` | string enum | 495 | 1,416 present, filled in by `dex` | 28 KB |
| `natDexTier` | string enum | 877 | 975 non-empty | 17 KB |

- Explicit counts include CAP and Custom rows.
- `Illegal` is a value, not an absence. In the ship set 911 entries have a `tier` other than `Illegal`.
- Values in brackets, such as `(OU)` and `(DUU)`, are distinct strings and need their own enum members.
- Older generations have their own tiers. Entries with a non-`Illegal` `tier` through `Dex.forGen(n)`: 151, 251, 392, 530, 701, 858, 1014, 814 for Gens 1 to 8. PS has 26 `data/mods/*/formats-data.ts` files, including side games and DLC states.
- `natDexTier` is mostly empty before Gen 8 (0 to 29 entries per generation, 899 in Gen 8).
- Against PS today, pinned `sim` 0.11.2 differs in 1 `tier` and 1 `isNonstandard` value.

## Format legality

| Value | Type | Coverage | Plain? |
|---|---|---|---|
| Format entry (`name`, `mod`, `gameType`, `desc`, `team`, display switches) | strings, booleans | 346 formats in PS `config/formats.ts` (103 use `gen9`, 19 `champions`, 14 to 36 each for Gens 1 to 8) | yes |
| `ruleset`, `banlist`, `unbanlist`, `restricted` | string lists | 1,248, 5,176, 944 and 693 list entries | yes |
| Rule definitions in PS `data/rulesets.ts` | 165 entries | `desc` 165, `ruleset` 23, `banlist` 22 are plain | mostly **code**: `onValidateSet` 36, `onValidateTeam` 25, `onValidateRule` 18, `onBegin` 66 and others |
| Per-species legality in a format | computed | none stored | **code** (team validator) |
| `isNonstandard` | string enum | 606 explicit species rows; 269 moves, 12 abilities, 344 items | yes, already ships as `availability` |

- Size of the plain part of all 346 formats: about 191 KB.
- 48 formats also hold functions. Those functions are excluded.
- `ruleset` entries name rules whose effect is code, so the lists alone do not tell a reader whether a team is legal.
- `availability` folds `Past`, `Gmax` and `Legends` into `past` (`scripts/build/lib/availability.ts`), so the reason for `past` is not kept.

## Ratings, flags, tags and settings

### Ability ratings

`rating`: number from -1 to 5 in steps such as 0.1, 0.5, 1.5. All 318 ship-set abilities have one (about 4.9 KB). Present in PS and `sim`, **absent in `dex`** (0 of 322).

### Move and item flags

- Move `flags` (38 names in the ship set of 935 moves) and ability `flags` (8 names) **already ship**. Not a gap.
- Items have no `flags` object. Their flags are loose keys, below. The item record ships none of these keys, though several repeat shipped data.

### Move values not shipped

Plain, on 334 ship-set moves, about 14 KB (`dex`). Counts are from PS and include 3 CAP moves.

| Keys (entries) | Type |
|---|---|
| `ignoreImmunity` (5) | boolean or object (`dex` also fills it on 274 moves) |
| `stallingMove` (11), `callsMove` (7), `breaksProtect` (5), `willCrit` (5), `thawsTarget` (5), `forceSwitch` (4), `hasCrashDamage` (4), `ignoreDefensive` (4), `ignoreEvasion` (4), `ignoreAbility` (9), `multiaccuracy` (3), `noPPBoosts` (3), `tracksTarget` (2), `sleepUsable` (2), `hasSheerForceBoost` (2), `stealsBoosts` (1), `smartTarget` (1) | boolean |
| `selfSwitch` (9) | boolean or string |
| `sideCondition` (15), `weather` (6), `pseudoWeather` (9), `terrain` (4), `slotCondition` (4), `overrideDefensiveStat` (3), `overrideOffensiveStat` (1), `overrideOffensivePokemon` (1) | string |
| `damage` (4: Dragon Rage 40, Sonic Boom 20, Night Shade and Seismic Toss `"level"`) | number or string |
| `selfBoost` (3) | object |
| `condition.duration` (84 ship-set moves, 1.2 KB) | number inside an object that otherwise holds code |

`self` (88 rows) is partly shipped: the build reads `self.boosts`, not `self.volatileStatus` or `self.sideCondition`.

### Item values not shipped

Plain, on 166 ship-set items, about 5.3 KB (`dex`).

| Key (PS entries) | Type | Note |
|---|---|---|
| `isBerry` (83), `isPokeball` (28), `isGem` (18), `isChoice` (3), `isPrimalOrb` (2), `ignoreKlutz` (8) | boolean | some may follow from `category`; not checked |
| `boosts` (13) | stat object | |
| `zMoveFrom` (17) | move name | the base move of a signature Z-move; I saw no shipped field that gives it |
| `zMove` (35) | string or `true` | largely repeats move `zCrystal` and item `type` |
| `megaStone` (93), `forcedForme` (62) | object, string | largely repeats forme triggers; row-by-row match not checked |
| `tags` (19, only `True Past`) | string list | |

### Species values from R/017

| Field | Ship-set entries | Note |
|---|---|---|
| `cannotDynamax` | 6 (Zacian, Zamazenta, Eternatus and their formes) | plain, a gap |
| `mother` | 3 (Nidoran-M, Volbeat, Indeedee) | plain, a gap |
| `canHatch` | 31 explicit in PS; `dex` computes `true` on 669 | plain, a gap |
| `nfe` | 530 | can be worked out from evolutions, so not a gap by the map's rule |
| `maxHP` | 1 | already ships as `fixedMaxHp` |
| `unreleasedHidden`, `maleOnlyHidden`, `gmaxUnreleased` | 0 in `dex` 0.11.2 | nothing to add; `hiddenAbilityUnreleased` already ships |

### Species tags

`tags` is plain: `Sub-Legendary` 82, `Restricted Legendary` 50, `Mythical` 61, `Ultra Beast` 11, `Paradox` 16, `Past Unobtainable` 18, `True Past` 33, `Pokestar` 17. pkdex's `SpeciesTag` has one `legendary` value, so the Sub-Legendary and Restricted split does not ship.

PS `data/tags.ts` defines formats' tag groups with filter functions (code).

### Learnset-side values from R/017

From `sim` `data/legality.js`. These may belong to ticket 003.

| Field | Coverage |
|---|---|
| `encounters` | 449 rows on 253 entries |
| `eventOnly` | 203 entries |
| event `source` | 55 of 1,513 event rows |
| event `emeraldEventEgg` | 19 event rows |

## Variable power and accuracy

**The formulas are code.** The `variablePower` and `variableAccuracy` strings named in R/017 are on 0 moves in `dex` 0.11.2.

| Code hook (PS `data/moves.ts`) | Moves |
|---|---|
| `basePowerCallback` | 53 (Gyro Ball, Low Kick, Reversal and others) |
| `onBasePower` | 18 (Facade, Brine, Knock Off and others) |
| `damageCallback` | 11 (Counter, Super Fang and others) |
| `onModifyMove` | 28 (not all change power or accuracy; Thunder and Blizzard change accuracy) |

Plain and already shipped: the base number in `power` (34 of the callback moves have one, 19 have none in the ship set), Z and Max powers, `ohko`, `multihit`, and the effect text that explains the rule. Plain and not shipped: `damage`, above.

## CAP and Custom entries

pkdex filters CAP out (`scripts/build/moves.ts`, `abilities.ts`, `availability.ts`).

| Kind | CAP | Custom |
|---|---|---|
| Species and formes | 83 (80 base species) | 19 (MissingNo., Pokestar entries, Xerneas-Neutral and others) |
| Moves | 3 | 0 |
| Abilities | 3 | 0 |
| Items | 2 | 0 |

- Learnsets: 80 CAP entries have one in `sim`, 6,068 (entry, move) pairs.
- Species data is plain (types, stats, abilities, height, weight, egg groups, colour, evolutions, tier). A rough dump of the 102 CAP and Custom species is about 27 KB, without learnsets.
- PokeAPI-sourced fields pkdex requires on a species (catch rate, growth rate and so on) would be absent. Not checked entry by entry.
- **Unverified:** CAP Pokémon are Smogon community designs. PS's MIT licence covers the repository, but I did not check for separate terms on CAP names and designs.

## Type-chart effects

Type-against-type multipliers already ship as `damageTaken`.

| Value | Type | Coverage | Source |
|---|---|---|---|
| Status, weather and priority immunities (non-type keys of `damageTaken`) | code `3` = immune | 13 pairs: Dark `prankster`; Electric `par`; Fire `brn`; Grass `powder`; Ground, Rock, Steel `sandstorm`; Ice `hail`, `frz`; Poison and Steel `psn`, `tox` | PS or `sim`; `dex` strips them |
| `HPivs`, `HPdvs` (Hidden Power spreads) | stat objects | `HPivs` non-empty on 15 types, `HPdvs` on 15 entries (PS). Not in the inventory. | PS, `dex` has them |

Together under 2 KB. Ticket A/017 chose to drop the status keys on purpose.

Effects from moves and abilities (Freeze-Dry, Flying Press, Thousand Arrows via `onEffectiveness`, and ability immunities) are **code**.

## Excluded: exists only as code

Per the map, no code or handler functions ship.

- Every `on*` handler on moves, abilities, items and conditions.
- `basePowerCallback`, `damageCallback`, `durationCallback`, `beforeTurnCallback`, `priorityChargeCallback`, `beforeMoveCallback`.
- Variable power, variable accuracy and dynamic type or category.
- Ability and item effects, including type immunities and Tera behaviour.
- The body of rules in `rulesets.ts`, the team validator and tag filters.
- Engine ordering numbers (`on*Priority`, `on*Order`, `on*SubOrder`) are plain numbers but mean nothing without the handlers. Recommended to exclude.

Plain data with no game meaning, also recommended to leave out: `spritenum`, `placeholderFor`, format display switches (`challengeShow`, `searchShow` and the like).

## How often tiers and legality change upstream

PS git history, 2025-12-27 to 2026-12-27.

| What | Commits | Distinct days | Calendar months touched |
|---|---|---|---|
| `formats-data.ts`, any change | 61 | 45 | 12 |
| `formats-data.ts`, tier lines | 61 | 45 | 12 |
| `formats-data.ts`, `isNonstandard` lines | 4 | 4 | 4 |
| `formats.ts`, any change | 334 | 123 | 13 |
| `formats.ts`, `banlist`, `restricted` or `ruleset` lines | 155 | 85 | 13 |
| `formats.ts`, format name lines | 79 | 45 | 12 |

- 13 months means both part-months of December appear.
- The line filters match text in diffs, so treat these as close estimates.
- Commit subjects show monthly usage-based tier shifts (for example June, July, September and October 2026) plus single bans and suspect unbans between them.
- `@pkmn/sim` had 16 npm releases in the same year. The latest is 0.11.3 (2026-12-13); pkdex pins 0.11.2. A tier shipped by pkdex is only as fresh as its last release.

## For the shape ticket

- Tiers and formats go stale within a month. Decide whether they belong in records, or in a separately dated file.
- `rating`, the immunity keys and tiers for every format need `sim` or PS, not `dex` alone.
- Also seen, not in the ticket or inventory: PS random-battle sets and levels (`data/random-battles`, about 2 MB, JSON files plus code). Not measured further.
