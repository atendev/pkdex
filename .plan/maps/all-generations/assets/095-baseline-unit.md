# Appendix A baseline unit against the build report's Changes column

Ticket 095. Scripts in this folder: `095-baseline-item-price.cjs <source cache pokeapi dir>` (the 291 rows and 24 items), `095-baseline-unit-pkmn.cjs` (the baseline unit from `@pkmn`; takes an optional `@pkmn` directory), `095-baseline-unit-shipped.cjs <build dir>` (the same unit read from shipped overlays) and `095-baseline-changes.ts <build dir> <field>...` (the report's Changes, split by cause; run with `bun`).

## The unit

The original scripts (`/tmp/wf007/*.cjs`) are gone, so the unit was recovered by trying candidates against the eight small counts. One candidate reproduces five of them exactly:

> A count is the number of (record, generation) pairs, for Gens 1 to 8, where the record exists in that generation (a `new Generations(Dex)` roster from `@pkmn/data`) and its value in that generation differs from the Gen 9 value of the same ID (`Dex.forGen(9)`, unfiltered).

| Field | Baseline | Pairs, `@pkmn` 0.10.11 | 0.10.15 | 0.11.2 | Distinct records, same rule |
| --- | ---: | ---: | ---: | ---: | ---: |
| species egg groups | 44 | **44** | 44 | 44 | 12 |
| species types | 85 | **85** | 85 | 85 | 29 |
| move target | 38 | **38** | 38 | 38 | 20 |
| move priority | 37 | **37** | 37 | 37 | 16 |
| item Fling | 3 | **3** | 3 | 3 | 1 |
| item Natural Gift | 171 | 170 | 170 | 170 | 64 |
| move accuracy | 144 | 139 | 139 | 139 | 47 |
| move PP | 153 | 146 | 146 | 146 | 37 |
| species base stats | 338 | 322 | 322 | 322 | 157 |
| move power | 336 | 327 | 327 | 327 | 100 |
| move category | 127 | 124 | 124 | 124 | 55 |
| move flags | 321 | 404 | 404 | 404 | 113 |
| move type | 132 | 116 | 116 | 116 | 10 |
| species abilities | 1,355 | 1,308 | 1,308 | 1,308 | 495 |

The five exact rows are strong evidence because the rival units miss them by wide margins (the rejected units below give 84, 132, 65 or 12 on rows where this rule gives 44 or 85), and the other nine rows sit within 1 to 5 percent except the two unrecovered ones. "The unit" is this rule; the residual belongs to the lost scripts' record filter.

Rejected units: distinct records (12 egg-group species, not 44); (record, generation) pairs over every generation with no existence filter (egg groups 84, types 132); pairs with both sides filtered by existence (types 65); changes between consecutive generations (move power 132). The pair counts are identical on 0.10.11, 0.10.15 and 0.11.2, so the "re-run on 0.10.15" note needs no new numbers from the version.

Not pinned: the baseline's flags (321 against 404) and move type (132 against 116), plus a 1 to 5 percent spread on power, PP, accuracy, base stats and abilities. The scripts are gone, so which flag keys counted and how special-cased move records were treated cannot be recovered. The unit is the same for those rows; the residual is the original script's record filter.

Item `price` is a different shape. The baseline's 291 is PokeAPI `itemprice` rows, one per (item, version group), for 24 items (reproduced by `095-baseline-item-price.cjs` below: 291 rows, 24 items, 291 distinct pairs). In the shipped overlays that is 262 cells of value differing from the snapshot (92 more hold a missing marker) on 23 items, in groups of Gens 1 to 8. Rows and groups are the unit there, not generations.

## Shipped overlays in the same unit

`095-baseline-unit-shipped.cjs` counts (record, generation) pairs where some group of the generation holds a value that differs from the snapshot (the Gen 9 value). Groups where the record is absent and cells that hold a missing marker are left out.

| Field | Baseline | Shipped pairs | Shipped group cells | Records |
| --- | ---: | ---: | ---: | ---: |
| species egg groups | 44 | **44** | 101 | 12 |
| species types (`forme.types`) | 85 | **85** | 258 | 29 |
| move target | 38 | **38** | 133 | 20 |
| move priority | 37 | **37** | 111 | 16 |
| item Fling | 3 | **3** | 6 | 1 |
| move accuracy | 144 | 145 | 466 | 53 |
| move PP | 153 | 155 | 474 | 44 |
| forme base stats | 338 | 323 | 1,049 | 158 |
| move flags | 321 | 311 | 952 | 113 |
| move power | 336 | 265 | 801 | 105 |
| move category | 127 | 108 | 414 | 55 |
| item Natural Gift | 171 | 262 | 588 | 67 |
| move type | 132 | 19 | 62 | 8 |
| forme abilities | 1,355 | 908 | 3,332 | 486 |

Five fields match the baseline exactly, and PP and accuracy are within two. The shipped value is lower for power, category, type and abilities because a value the sources do not give ships as a missing marker, which this count leaves out (move power 165 marker cells, forme abilities 1,573). The `@pkmn` pairs above show the baseline's own residual is small for power (327 against 336), so the shipped gap on power, category, type and abilities is most plausibly data the shipped build marks missing or whose group the presence rosters drop, not a difference of unit (inferred from the marker counts, not traced per record). The reason for the Natural Gift gap (shipped 262 pairs on 67 items against 171 on 64) was not traced; the shipped overlays hold Gens 4 to 7 values per group and the baseline sat on `@pkmn` generations.

## The report's Changes column

Changes (`scripts/pipeline/historyReport.ts`) counts how often the effective value differs from the previous version group, over every group in `RELEASE_ORDER` where the record exists, summed over records. It reproduces from the shipped build exactly (move power 1,059, PP 954, forme base stats 202, forme abilities 2,614, move category 57, item price 195).

It differs from the baseline in three ways:

1. **Transitions, not differences from Gen 9.** A value that was A through Gen 3 and has been B since counts once in Changes, and in the baseline unit once for each of Gens 1 to 3.
2. **Missing markers count.** A value to marker, or marker to value, is a change. For move power, 897 of the 1,059 changes involve a marker and 162 are value to value. For PP, 896 of 954 and 58. For forme abilities, 1,889 of 2,614 and 725. For item price, 149 of 195 and 46. Forme base stats, category and the other fields with no markers show only value changes.
3. **All 32 version groups, in release order, side games and DLC included.** Release order is by date, so Colosseum and XD (Gen 3) sit between main-series groups of other generations, and a group with its own values or markers changes the value on each side of it. Transitions between groups of different generations are 323 of move power's 1,059.

Changes with the markers removed is the count nearest the baseline unit: move power 162 transitions against 327 pairs, forme base stats 202 against 322. They still do not match, because (1) and (3) remain. No conversion between the two exists, so the report stops pointing at Appendix A.

## Decision

The unit is pinned in spec Appendix A row 95. The report's Differences text no longer says to compare Changes with Appendix A, and the two stay different counts. The baseline unit is reproducible by `095-baseline-unit-shipped.cjs`; the report does not gain a column, because the unit needs the generation of every group and a per-generation view of the sparse overlays, which the build report does not carry.

## Recorded run output

Run on 2026-12-09 from the repo root. The build was `bun run scripts/index.ts --offline --allow-shrink` into a scratch directory.

### node 095-baseline-item-price.cjs <.cache/sources/pokeapi of the 2026-12-08 PokeAPI fetch>

```
itemprice rows 291 items 24 distinct (item, version group) pairs 291
```

### node 095-baseline-unit-pkmn.cjs <directory of an installed @pkmn 0.10.11 (`dex` and `data` inside)>

```
species eggGroups pairs 44 distinct 12
species types pairs 85 distinct 29
species baseStats pairs 322 distinct 157
species abilities pairs 1308 distinct 495
moves power pairs 327 distinct 100
moves flags pairs 404 distinct 113
moves pp pairs 146 distinct 37
moves accuracy pairs 139 distinct 47
moves type pairs 116 distinct 10
moves category pairs 124 distinct 55
moves target pairs 38 distinct 20
moves priority pairs 37 distinct 16
items naturalGift pairs 170 distinct 64
items fling pairs 3 distinct 1
```

### node 095-baseline-unit-pkmn.cjs <directory of an installed @pkmn 0.10.15>

```
species eggGroups pairs 44 distinct 12
species types pairs 85 distinct 29
species baseStats pairs 322 distinct 157
species abilities pairs 1308 distinct 495
moves power pairs 327 distinct 100
moves flags pairs 404 distinct 113
moves pp pairs 146 distinct 37
moves accuracy pairs 139 distinct 47
moves type pairs 116 distinct 10
moves category pairs 124 distinct 55
moves target pairs 38 distinct 20
moves priority pairs 37 distinct 16
items naturalGift pairs 170 distinct 64
items fling pairs 3 distinct 1
```

### node 095-baseline-unit-pkmn.cjs (no argument: the repo's `node_modules/@pkmn`, version 0.11.2 at run time)

```
species eggGroups pairs 44 distinct 12
species types pairs 85 distinct 29
species baseStats pairs 322 distinct 157
species abilities pairs 1308 distinct 495
moves power pairs 327 distinct 100
moves flags pairs 404 distinct 113
moves pp pairs 146 distinct 37
moves accuracy pairs 139 distinct 47
moves type pairs 116 distinct 10
moves category pairs 124 distinct 55
moves target pairs 38 distinct 20
moves priority pairs 37 distinct 16
items naturalGift pairs 170 distinct 64
items fling pairs 3 distinct 1
```

### node 095-baseline-unit-shipped.cjs <build>

```
field | recordGenPairs(Gen1-8) | recordGroupCells | records | markerCells
ability.effect | 292 | 871 | 107 | 0
ability.flags | 25 | 76 | 10 | 0
ability.shortEffect | 153 | 475 | 69 | 0
forme.abilities | 908 | 3332 | 486 | 1573
forme.baseStats | 323 | 1049 | 158 | 0
forme.evYield | 11 | 44 | 7 | 1573
forme.hiddenAbilityUnreleased | 234 | 275 | 217 | 5096
forme.types | 85 | 258 | 29 | 0
item.effect | 129 | 387 | 65 | 8
item.fling | 3 | 6 | 1 | 5328
item.naturalGift | 262 | 588 | 67 | 5778
item.price | 117 | 262 | 23 | 92
item.shortEffect | 113 | 338 | 61 | 8
move.accuracy | 145 | 466 | 53 | 153
move.ailments | 24 | 78 | 15 | 155
move.category | 108 | 414 | 55 | 0
move.critRatio | 10 | 24 | 8 | 153
move.drain | 0 | 0 | 0 | 153
move.effect | 1002 | 3021 | 304 | 153
move.flags | 311 | 952 | 113 | 0
move.heal | 0 | 0 | 0 | 153
move.multihit | 1 | 2 | 1 | 153
move.ohko | 0 | 0 | 0 | 153
move.power | 265 | 801 | 105 | 165
move.pp | 155 | 474 | 44 | 153
move.priority | 37 | 111 | 16 | 0
move.recoil | 12 | 42 | 6 | 153
move.shortEffect | 309 | 1000 | 139 | 153
move.statChanges | 37 | 124 | 16 | 153
move.target | 38 | 133 | 20 | 0
move.type | 19 | 62 | 8 | 0
species.eggGroups | 44 | 101 | 12 | 1771
```

### bun run 095-baseline-changes.ts <build> ...

```
{"forme.baseStats":{"total":202,"valueToValue":202,"markerInvolved":0,"crossGen":196},
"forme.abilities":{"total":2614,"valueToValue":725,"markerInvolved":1889,"crossGen":1608},
"move.power":{"total":1059,"valueToValue":162,"markerInvolved":897,"crossGen":323},
"move.pp":{"total":954,"valueToValue":58,"markerInvolved":896,"crossGen":227},
"move.category":{"total":57,"valueToValue":57,"markerInvolved":0,"crossGen":57},
"item.price":{"total":195,"valueToValue":46,"markerInvolved":149,"crossGen":61}}
```
