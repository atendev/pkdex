# Research: what can be split by version group

Date: 2026-12-02. Ticket: [002](../tickets/002-version-group-history-sources.md). Builds on [research-sources.md](./research-sources.md).

## Sources and method

| Source | Version | Used as |
|---|---|---|
| PokeAPI GraphQL, `https://graphql.pokeapi.co/v1beta2` | live, 2026-12-02 | candidate source |
| `@pkmn/dex`, `@pkmn/data` | 0.10.11, installed | candidate source |
| `@pkmn/mods`, `@pkmn/sim` | 0.11.0 npm tarballs, parsed with the TypeScript parser, not executed | candidate source |
| [smogon/pokemon-showdown](https://github.com/smogon/pokemon-showdown) | commit `fa76963d` | the code behind `@pkmn` |
| pret disassemblies [pokered](https://github.com/pret/pokered), [pokeyellow](https://github.com/pret/pokeyellow), [pokegold](https://github.com/pret/pokegold), [pokecrystal](https://github.com/pret/pokecrystal), [pokeruby](https://github.com/pret/pokeruby), [pokeemerald](https://github.com/pret/pokeemerald), [pokefirered](https://github.com/pret/pokefirered), [pokediamond](https://github.com/pret/pokediamond), [pokeheartgold](https://github.com/pret/pokeheartgold), [pokeplatinum](https://github.com/pret/pokeplatinum) | default branch on the date above, pokeplatinum `79f40c4` | game data for checking |
| [PKHeX](https://github.com/kwsch/PKHeX) `PKHeX.Core/Moves/MoveInfo*.cs` and `Resources/byte/personal/*` | commit `e5ef2d94` | game-extracted tables for checking |

pret and PKHeX only check the two candidate sources here. The map rules out new data sources. PKHeX is a third-party save editor, so treat it as strong evidence, not as the game itself. All scripts were temporary.

## 1. Which source can tell version groups apart

The live PokeAPI schema decides this. A history table can split a generation only if it has `version_group_id`.

| Field | PokeAPI key | `@pkmn` inside one generation | Can split a generation |
|---|---|---|---|
| Species types | `pokemontypepast.generation_id` | none | no |
| Base stats, EV yield | `pokemonstatpast.generation_id` | `gen8legends` overrides one forme (Cherrim-Sunshine) | no |
| Abilities per species | `pokemonabilitypast.generation_id` | `gen9predlc` (Shiftry, Piplup line), `gen5bw1` (Basculin-Blue-Striped, unreleased hidden flags) | `@pkmn` only, a few formes |
| Type chart | `typeefficacypast.generation_id` | none found | no |
| Move power, PP, accuracy, type, effect chance, effect id | `movechange.version_group_id` | `gen1jpn`, `gen7letsgo`, `gen9dlc1`, `gen9predlc`, `champions` | yes, both |
| Move priority, target, damage class, flags | no history | `gen7letsgo` (Teleport priority), flags in `gen9dlc1` and `champions` | `@pkmn` mods only |
| Ability effect prose | `abilitychange.version_group_id` | per generation text only | PokeAPI |
| Move effect prose | `moveeffectchange.version_group_id` | per generation text only | PokeAPI, but its rows all sit on the first group of a generation |
| In-game text for moves, abilities, items | `*flavortext.version_group_id` | none | PokeAPI |
| Item price | `itemprice.version_group_id` | none | PokeAPI, 24 items only |
| Item fling, effect, presence | no history (`itemgameindex` is per generation) | per generation, availability flags in mods | no |

## 2. Completeness of the PokeAPI rows keyed by version group

`movechange` rows by group: Gold/Silver 20, Ruby/Sapphire 2, Diamond/Pearl 19, Platinum 1, Black/White 40, X/Y 83, Sun/Moon 11, Let's Go 5, Sword/Shield 16, Scarlet/Violet 1. Only the Platinum and Let's Go rows fall inside a generation.

`abilitychange`: Emerald 19, Diamond/Pearl 13, Platinum 1, Black/White 19. All 52 have English prose. Emerald and Platinum are splits inside a generation. Nothing after Black/White.

`moveeffectchange`: Gold/Silver 14, Diamond/Pearl 6, Black/White 8. All 28 have English prose.

`itemprice`: 291 rows covering 24 items (the Balls, TM01 and TM02). The live `item` type has no flat price column.

English flavour text has no rows for these groups:

- Moves: Gen 1 (including both Japanese groups), Colosseum, XD, both SwSh DLC groups, Mega Dimension, Champions. Teal Mask has 3 and Indigo Disk 1.
- Abilities: Gens 1 and 2, Colosseum, XD, SwSh DLC, PLA, Z-A, Mega Dimension. Champions has 8. Let's Go has 233 rows although the game has no abilities, so rows do not prove the mechanic exists.
- Items: Gens 1 and 2, Colosseum, XD, all DLC groups, Mega Dimension, Champions.

Share of entities whose English text differs between two groups (differing / present in both):

| Pair | Move | Ability | Item |
|---|---|---|---|
| Gold-Silver, Crystal | 1/251 | | |
| Ruby-Sapphire, Emerald | 7/354 | 0/76 | 27/281 |
| Emerald, FireRed-LeafGreen | 352/354 | 0/76 | 307/307 |
| Diamond-Pearl, Platinum | 7/467 | 0/123 | 5/441 |
| Platinum, HeartGold-SoulSilver | 19/467 | 20/123 | 96/444 |
| Black-White, B2W2 | 6/559 | 0/164 | 1/606 |
| X-Y, ORAS | 5/617 | 4/188 | 75/680 |
| Sun-Moon, USUM | 1/719 | 5/232 | 4/809 |
| USUM, Let's Go | 17/728 | 15/233 | 142/896 |
| Sword-Shield, BDSP | 18/511 | 2/267 | 423/1544 |
| Sword-Shield, PLA | 121/590 | | 368/1550 |
| Scarlet-Violet, Z-A | 307/311 | | 72/2118 |

Differences were counted after collapsing whitespace and soft hyphens. They include wording-only edits.

## 3. What actually differs inside a generation, per game data

### 3.1 Moves

- Gen 1: `data/moves/moves.asm` is identical in pokered and pokeyellow, ignoring comments.
- Gen 2: the same file is identical in pokegold and pokecrystal.
- Gen 3: pokeruby and pokeemerald `battle_moves` have 0 differences in power, type, accuracy, PP, priority and effect chance. pokeemerald and pokefirered differ in one value, Nature Power accuracy (95 and 0).
- Gen 4: across 460 of 467 moves matched by name, one value differs. Hypnosis accuracy is 70 in pokediamond `files/poketool/waza/waza_tbl.json`, 60 in pokeplatinum `res/moves/hypnosis/data.json` and 60 in the HeartGold `waza_tbl.narc`. Platinum and HeartGold show 0 differences. Do not read pokeplatinum's `res/prebuilt/.../waza_tbl.narc`, which still holds 70.
- Gens 5, 6, 7: only PP could be checked, and PKHeX keeps one PP table per generation, so it cannot compare the two main pairs.
- Let's Go against USUM: PP differs for Absorb (25, then 15) and Mega Drain (15, then 10) among move IDs 1 to 165. PokeAPI has these plus power for Absorb (20, 40), Mega Drain (40, 75), Solar Beam (120, 200) and Sky Attack (140, 200). `@pkmn/mods` `gen7letsgo` gives the same six values independently, and adds Teleport priority -6 (`@pkmn` Gen 7 says 0, PokeAPI says -6 for every group).
- PLA against SwSh: PKHeX PP differs for 76 usable moves (Tackle 35, then 30). No candidate source has them. `@pkmn/sim` `gen8legends` has no moves file.
- Z-A against SV: PKHeX PP tables agree for all usable moves. Move type differs for Growth only (Grass in Z-A). Neither candidate source has that.
- BDSP: `@pkmn/sim` `gen8bdsp` moves override only availability and one flag. PKHeX reuses the SwSh PP table for BDSP.
- SV patches: Showdown `gen9predlc` (inherits `gen9dlc1`) has Grassy Glide 60, Luster Purge 70 and Mist Ball 70. `gen9dlc1` overrides only the last two, so Grassy Glide is already 55 there. Current Gen 9 is 55, 95, 95. PokeAPI puts the Mist Ball change on `scarlet-violet` and has no row for Luster Purge or Grassy Glide. These patch values rest on Showdown alone.
- Japanese Red/Green: `@pkmn/mods` `gen1jpn` has Blizzard freeze 30% and Swift accuracy 100. PokeAPI has no row. Showdown is the only evidence, and whether Japanese Blue shares them is unverified.
- Champions: the `champions` mod overrides 25 base powers, 15 PP values, 5 accuracies and 2 types. PokeAPI has no `movechange` rows for it.

### 3.2 Species

PKHeX species tables were compared for default entries (forms not compared).

| Pair | Species compared | Differences in stats, types, abilities |
|---|---|---|
| RB, Y | 151 | none |
| GS, C | 251 | none |
| RS, E, FR, LG | 386 | Deoxys stats only, a different forme per game |
| DP, Pt, HGSS | 493 | none |
| BW, B2W2 | 649 | none |
| XY, ORAS | 721 | none |
| SM, USUM | 802 | none |
| USUM, Let's Go | 151 | none |
| SwSh, BDSP | 322 | none |
| SwSh, PLA | 150 | none |
| SV, Z-A | 255 (numbers up to 1010) | Meditite Attack 40, then 56. Medicham Attack 60, then 84 |

Z-A entries above 1010 are not species in that table and were left out. PKHeX holds the latest SV patch only. The one ability split inside SV comes from Showdown: `gen9predlc` gives Shiftry Early Bird where current Gen 9 gives Wind Rider. PokeAPI places that change at the Gen 9 boundary (`pokemonabilitypast` slot 2, generation 8, `early-bird`).

### 3.3 Type chart

`data/types/type_matchups.asm` is identical between pokered and pokeyellow, and between pokegold and pokecrystal. Gens 3 and later were not checked inside a generation. Neither source can express such a split.

### 3.4 Items

Neither candidate source records item values by version group beyond text and the 24 priced items. Version mods change availability only, apart from one code hook in `gen9dlc1` and one text in `champions`. Item values were not checked against game data.

## 4. `@pkmn` version mods

| Mod | Value changes |
|---|---|
| `gen1jpn` | 2 moves, plus engine code and a learnset legality table |
| `gen3rs`, `gen3frlg` | availability and tiers only |
| `gen4pt` | tiers and availability only. Nothing for Diamond/Pearl exists |
| `gen5bw1` | unreleased hidden ability flags (164), 1 forme's abilities |
| `gen6xy`, `gen7sm` | availability and unreleased hidden ability flags |
| `gen7letsgo` | 5 moves (4 powers, 2 PP, 1 priority), evolutions (29) |
| `gen8dlc1` | availability, 2 move descriptions |
| `gen8bdsp` (`@pkmn/sim`) | availability, learnsets, some evolution fields |
| `gen8legends` (`@pkmn/sim`) | 1 forme's stats, 9 evolutions, learnsets |
| `gen9dlc1` | 2 move powers, flags on 6 moves, availability, 1 CAP species |
| `gen9predlc` | 1 move power, 4 species' abilities, availability |
| `champions` | 25 base powers, 15 PP, 5 accuracies, 2 types, flags, effects |

The mods model what a battle simulator needs. An absent override does not prove the games agree.

## 5. Deriving and checking a per-version-group value

PokeAPI resolved on its own gives wrong values (section 6). Taking `@pkmn` as the base and PokeAPI only as a difference avoids that.

1. Base value: `@pkmn` for the group's generation. For side games read `Dex.forGen(n)`, because `@pkmn/data` drops species absent from that generation's main games (Empoleon in Gen 8, present in BDSP).
2. PokeAPI difference: resolve `movechange` at the group and at the generation's reference group. Where the two differ, use the group's value. Resolution per field is the first later row by `versiongroup.order` with a non-null value, else the current value. Keep the Let's Go rows in the chain.
3. References: Yellow, Crystal, FireRed-LeafGreen, HeartGold-SoulSilver, B2W2, ORAS, USUM, Sword-Shield, Scarlet-Violet.
4. Mod overlays: `gen7letsgo`, `gen1jpn`, `champions`, and if SV patch states are wanted, `gen9predlc` and `gen9dlc1`.
5. Prose: PokeAPI text by group as it is. `@pkmn` `desc` and `shortDesc` are per generation.

Step 2 was run over every generation up to 7 moves and over power, PP, accuracy, type and effect chance. It produced exactly 7 differences: Hypnosis accuracy in Diamond/Pearl and the six Let's Go values. All 7 are confirmed by a disassembly or by `gen7letsgo`. Every other tested group matched its reference.

Checks a build could run:

- Fail when the set of derived differences changes from the reviewed list.
- Compare PokeAPI at each reference group with `@pkmn`, and fail on any conflict outside a reviewed list.
- Compare `gen7letsgo` with the Let's Go differences.
- One-off or pinned comparison with pret (Gens 1 to 4) and PKHeX (PP, species tables). Whether to pin them belongs to [012](../tickets/012-validation-and-release-checks.md). Check their licences before copying files.

Whether `@pkmn` base values need a version group key at all, and which value Scarlet/Violet and its DLC groups carry after patches, are decisions for later tickets.

## 6. Where the sources disagree

### 6.1 PP against PKHeX

`@pkmn` matched the PKHeX PP table for every compared move in all main-series groups, Gens 1 to 9. PokeAPI mismatches:

| Group | Count | Moves |
|---|---|---|
| RB, Y | 3 | Soft-Boiled, Rest, Struggle |
| GS, C | 4 | Soft-Boiled, Rest, Milk Drink, Mind Reader |
| RS, E, FRLG | 5 | adds Slack Off |
| DP, Pt, HGSS | 7 | adds Recover, Roost |
| BW to ORAS | 6 | the six recovery moves above |
| SM to SwSh, BDSP | 7 | adds Shore Up |
| Let's Go | 3 | Recover, Soft-Boiled, Rest |
| SV | 1 | Take Heart |
| PLA | 91 | no PLA rows at all |
| Z-A | 0 | |

The recovery moves show 5 in PokeAPI where the games before SV have 10. PokeAPI is missing the SV change rows.

### 6.2 Other conflicts from the first research

| Case | Verdict | Evidence |
|---|---|---|
| Cryogonal Attack and Defense, Gens 5 and 6 | `@pkmn` is right | PKHeX B2W2 and ORAS tables match `@pkmn` |
| Minior stats | forme mapping, not an error | the game's default entry is 60/60/100/60/60/100, which is PokeAPI's Meteor default |
| Unreleased hidden abilities (Milotic Gen 5, the four Tapus Gen 7) | policy choice | the game tables hold them, `@pkmn/data` omits them; superseded by [ticket 044](../tickets/044-unreleased-hidden-abilities.md): the mark follows the `unreleasedHidden` flag, which none of these carry |
| Luster Purge, Grassy Glide in Gen 8 | `@pkmn` (70) is backed by Showdown only | no PokeAPI row |
| `@pkmn` ability numbers | `@pkmn` is wrong | `Tablets of Ruin` and `Beads of Ruin` both report 284. PokeAPI has 286 and 287 |

Apart from the rows above, `@pkmn` default species stats and ability sets matched the PKHeX tables for RB, Crystal, Emerald (except the Deoxys forme), HGSS, B2W2, ORAS, USUM, SwSh and SV.

## 7. The unverified items

| Item | Result |
|---|---|
| `V` learnset code | Showdown `sim/dex-species.ts`: "V = Virtual Console or Let's Go transfer, only 7V/8V is valid". `sim/team-validator.ts` treats `7V` as a Gen 1 or 2 Virtual Console transfer and `8V` as "Gen 7 Let's Go! HOME transfer". It records how a Pokemon arrived, not a learn method in the game |
| Mind Reader PP | 5 in pokegold, pokecrystal, pokeemerald, pokefirered and PKHeX. PokeAPI's 40 for Gens 2 to 4 comes from a wrong Black/White `movechange` row |
| Struggle PP | 10 in Gen 1 (pokered, pokeyellow, PKHeX), 1 from Gen 2 (pokegold on). `@pkmn` is right, PokeAPI says 1 for Gen 1 |
| Take Heart PP | 15 in SV and 10 in PLA (PKHeX). `@pkmn` has 15 for SV. PokeAPI's 10 is the PLA value |
| Bide type, Gen 1 | Normal (pokered, pokeyellow, PKHeX). `@pkmn` `???` is a simulator device. Showdown `data/mods/gen1/moves.ts` comments "Will look as Normal but it's STAB-less". PokeAPI is right. It was the only Gen 1 move type that differed |

## 8. Limits

- Forms were not compared inside a generation.
- Power, accuracy, priority, target and flags were not checked against game data for Gens 5 to 7 pairs, SwSh DLC, BDSP, PLA, Z-A or Champions.
- PKHeX cannot separate BW from B2W2, XY from ORAS or SM from USUM for PP.
- Type chart (Gen 3 on) and item values were not checked against game data.
- 7 Gen 4 moves did not match by name and were skipped.
- Whether Z-A uses its stored PP values in play was not checked.

## Gaps

| Data | Games affected | What was checked | Status | Found by |
|---|---|---|---|---|
| Base stat changes specific to the game (Meditite and Medicham Attack) | Legends: Z-A | PokeAPI, `@pkmn`; difference seen in PKHeX | reported | ticket 002 |
| Move type change specific to the game (Growth is Grass) | Legends: Z-A | PokeAPI, `@pkmn`; difference seen in PKHeX | reported | ticket 002 |
| Move PP (76 moves differ from Sword/Shield) | Legends: Arceus | PokeAPI, `@pkmn/sim`; difference seen in PKHeX | reported | ticket 002 |
| Move priority, target, damage class and flags by version group | All except Let's Go and Champions mods | PokeAPI has no history, `@pkmn` is per generation | reported | ticket 002 |
| Item price by version group, beyond 24 items | All | PokeAPI `itemprice`, `@pkmn` | reported | ticket 002 |
| Item fling, effect values and presence by version group | All | PokeAPI, `@pkmn` and mods | reported | ticket 002 |
| Structured effect-change prose after Black/White | B2W2 onward | PokeAPI `abilitychange`, `moveeffectchange`; `@pkmn` text is per generation | reported | ticket 002 |
| In-game move text | Gen 1, Colosseum, XD, SwSh DLC, Mega Dimension, Champions, nearly all SV DLC | PokeAPI | reported | ticket 002 |
| In-game ability text | Colosseum, XD, SwSh DLC, Legends: Arceus, Z-A, Mega Dimension, most of Champions | PokeAPI | reported | ticket 002 |
| In-game item text | Gens 1 and 2, Colosseum, XD, all DLC groups, Mega Dimension, Champions | PokeAPI | reported | ticket 002 |
