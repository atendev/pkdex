# Sources for missing places, encounters and prices (ticket 006)

Checked 2026-12-27. "Found" means an allowed source holds the data, not that a join or extractor exists. Counts from old tickets and reports were not rebuilt.

## Read this first

1. **Bulbapedia fills much more than the old tickets assumed.** It has level ranges for Paldea and Hisui areas, shop tables for DLC towns, and prices per game. Tickets 112 and 116 looked only at Serebii and PokeAPI.
2. **The map's licence rule removes more than it names.** "Sources with no licence ... stay out" also covers Serebii and pret, which have no licence ([ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md), licence table). Serebii and Almar's data already ships (Paldea `WildPlace` rows, Sword and Shield held items, Colosseum and XD prices). This file uses none of the three for new data. Whether shipped data stays is the owner's call.
3. **No source found gives encounter rates for Legends: Arceus or the Grand Underground.** PokeAPI's current master has no new rows for any gap here.

## Allowed sources used

| Key | Source and licence | Pin | Terms of use here |
|---|---|---|---|
| BP | Bulbapedia, text CC BY-NC-SA 2.5 | page revisions, listed at the end | MediaWiki API, 5 s delay, numbers and official game text only (map Notes, ADR 0005 update 2026-12-14) |
| PH | kwsch/PKHeX, GPL-3.0-or-later | `cd20cbed02fb817663cd52ee711418a5d4563a4c` | numbers and ids only, no text (ADR 0005). Static, gift and trade tables are C# source, which ADR 0005 does not yet read for this |
| PA | PokeAPI, BSD-3-Clause | `acf7a9d3a061c6865648e8dc6ce970ae664962fc` (2026-12-21) | already a source |

## What PokeAPI has now

Read from `data/v2/csv` at the pin.

- `encounters.csv`: 0 rows for Brilliant Diamond, Shining Pearl, Legends: Arceus, Scarlet, Violet, the Paldea DLC, Legends: Z-A, Mega Dimension and Champions. Omega Ruby and Alpha Sapphire have 526 each.
- Paldea: 84 locations, 0 areas. Hisui: 89 locations, 89 areas, so Arceus place rows have somewhere to go.
- `item_prices.csv`: 291 rows, none for a DLC version group. Colosseum and XD have 1 each, Legends: Arceus 3.
- Issues [#1451](https://github.com/PokeAPI/pokeapi/issues/1451) (trades), [#695](https://github.com/PokeAPI/pokeapi/issues/695) (one-time) and [#1017](https://github.com/PokeAPI/pokeapi/issues/1017) (Hisui) are open. No open pull request adds any of this (title and body search for "encounter" and "price").

## Paldea places

| Gap | Verdict | Source, coverage, check |
|---|---|---|
| Levels and spawn weights for standard spawns (ticket 112 said none) | **found** | BP `{{Catch/entry9}}`: species, version, terrain, level range, level after scaling, weight by time of day. Sampled: South Province Area One (43 rows) and Two (52), Area Zero (166), Canyon Biome (152), Kitakami Wilds (16), Oni Mountain (20). The template source confirms the columns. The number is a weight, not a percent (values such as 250 and 400). **Unverified:** coverage of the other area pages |
| Same, levels only | **found** | PH `encounter_wild_paldea.pkl`: location number, species, levels. No version or DLC split, no rate. Needs a number-to-place table. Not decoded here |
| Great Crater of Paldea | **partial** | BP page has items and special encounters. It marks its full spawn list incomplete |
| Zero Gate | **none** for encounters | BP page holds no spawn or item rows |
| Research Stations 1 to 4 | **partial** | BP Area Zero page has "Outside Research Station No. 1/2/3" encounter sections. Station 4 rows not confirmed |
| Blueberry Academy | **no wild encounters**, shop and trainers found | BP page: 43 shop entries, trainers, no encounter template |
| A PokeAPI location id for these seven | **none** | PA has none. pkdex would need its own ids |
| Fixed spawns | **found** | BP `{{Catch/entry9/special}}`, PH `encounter_fixed_paldea.pkl` (not decoded) |
| Items on the ground and hidden | **found** | BP `{{itemlist}}` per place: 91 rows in South Province Area One, 29 in Area Two, 47 in Area Zero, 34 in Canyon Biome |
| Trainers | **found** | BP `{{Trainerentry}}` per place |
| Gimmighoul | **found** | BP "Gimmighoul Coins" section and Chest Form special rows per place. **Unverified:** every place |
| Raid dens: species by map and stars | **found** | PH `encounter_gem_paldea`, `_kitakami`, `_blueberry`, `dist`, `might` (not decoded; see ticket 005) |
| Raid dens: where each den is | **none** | Not on the two BP area pages or the Tera Raid Battle page as read, and PH splits raids by map only. **Unverified** beyond that |

pkdex has no record for trainers or ground items. That is a shape choice for ticket 012.

## BDSP and Grand Underground rows

| Gap | Verdict | Source, coverage, check |
|---|---|---|
| Gifts, eggs, fossils, statics, roamers | **found** | PH `Encounters8b.cs`: species, level, location number, version. Read: starters, Eevee, two eggs, seven fossils, Mew, Jirachi, legendaries |
| In-game trades | **found** | PH `TradeGift_BDSP` (4: species, level, no location); BP trade rows give the place (Oreburgh City checked) |
| Forms | **found** | BP rows already on the route pages; PH `encounter_bd`/`_sp` as check |
| Backlot (Trophy Garden) | **found** | BP Trophy Garden, 23 BDSP rows |
| Solaceon Ruins | **found, join unsolved** | BP has 28 rows under room labels that do not match PokeAPI's 18 areas |
| Oreburgh, Floaroma, Snowpoint, Eterna Condominiums, Mining Museum | **found** | BP trade and gift rows, PH statics and trades |
| Honey Tree "None" | **found** | BP Honey Tree page (ticket 154: each table with "None" sums to 100). It is a rate, not a Pokémon row |
| Rates finer than half | **found** | BP: only seven 14.3% rows, in two caves with no area (ticket 154) |
| Grand Underground levels by story | **found** (new) | BP Grand Underground page has a table by badge count (1 badge 16-20 up to 8 badges 50-55). Per-cave pages give one span (Spacious Cave 16-63). **Unverified:** the table's 0 and National Dex rows |
| Story effects (which species appear when) | **partial** | BP lists unlock conditions. **Unverified** per species |
| Statue effects | **rule only, no numbers** | BP "Pokémon Statues": rules for type boosts and a limit of 18, no percentages |
| Grand Underground rates | **none** | BP cave rows read "Varies". PH slot files hold no rate (ticket 156) |
| Grand Underground slots per cave | **none** | PH's 75 areas per game are tied to no cave (ticket 156) |

## Legends: Arceus, Colosseum and other encounter holes

| Gap | Verdict | Source, coverage, check |
|---|---|---|
| Arceus place rows with levels, time and weather | **found** | BP `{{Catch/entryla}}` on sublocation pages: level, alpha level, time, weather. Aspiration Hill has 11 to 17 matching lines, Spring Path 26, Solaceon Ruins 28. PH `encounter_la.pkl` is the level check (not decoded here) |
| Arceus rates | **none** | No rate column in the BP template; PH files hold none (ADR 0005, 2026-12-09) |
| Arceus statics and gifts | **found** | PH `Encounters8a.cs`: species, form, level, location number |
| Arceus mass outbreaks, distortions | **partial** | PH slot kinds; BP Mass outbreak page. **Unverified:** neither was parsed |
| Suicune's Hydro Pump in Deep Colosseum | **found** | PH `Encounters3Colo.cs` (Suicune, level 40, moves with id 56, location 125) and BP Deep Colosseum page agree. It needs a variant shape |
| Second Murkrow | **found** | PH: same species, level and moves, heart gauge 7000 against 6000, noted as the rematch entry. BP list gives 6000 |
| Colosseum wild encounters | **not a gap** | Gifts and Shadow Pokémon only; PH `Gifts`, `Starters`, `Shadow`, `EReader` cover them. Pokemon-XD-Code has no Colosseum encounter file in its checked-in exports |
| Trades and one-time encounters, all games (#1451, #695) | **found, per game** | PH static, gift and trade C# tables (read for BDSP, Arceus, SV, Colosseum, XD); BP trade rows. **Unverified:** other generations' files |
| Omega Ruby and Alpha Sapphire partial | **found** | BP Hoenn Route 103 has 19 ORAS rows with levels and rates. **Unverified:** other routes |
| Sun/Moon shaking grass and similar (#1454) | **likely** | BP Alola Route 1 has `entry7`/`entryusum` rows. **Unverified:** no shaking-grass row was checked |
| Scarlet, Violet, DLC | **found** | see Paldea places |
| Legends: Z-A | **found** | BP Wild Zone 1: `{{Catch/entryza}}` with levels and time, no rate. PH `encounter_za` for levels |
| Mega Dimension | **levels only** | PH `encounter_hyperspace_za`. BP Hyperspace Lumiose has no encounter template |
| Champions | **none, probably not a gap** | **Unverified:** no page was read; the game is taken to have no wild encounters |

## Prices

### The 56 DLC values

| Values | Verdict | Evidence |
|---|---|---|
| Teal Mask and Indigo Disk, 11 balls each (22) | **found, direct** | BP Mossui Town and Canyon Biome shop tables give buy prices; BP ball pages' SV row gives sell |
| Same two groups, Premier Ball (2) | **found, game-wide** | SV row: no buy price, sell 5. Neither DLC shop lists it |
| Isle of Armor and Crown Tundra, Great and Ultra (4) | **found, direct** | BP Fields of Honor, Freezington, Slippery Slope shop tables: 600 and 800 |
| Same two groups, other 10 balls (20) | **found, game-wide only** | BP ball pages' SwSh row. It is not DLC-specific |
| TM01 and TM02, four groups (8) | **found, game-wide**; TM02 in Sword and Shield has no price | BP TM001 and TM002 rows. SV: sell 400 (TM001 checked, TM002 row checked). SwSh: TM01 buy 40,000, TM02 N/A |

The owner has to accept that a game's price row covers its DLC for 30 of the 56. The map bars inherited values, so this is a reading rule, not a copy: confirm it in ticket 012. Buy prices in the SwSh row agree with the 600 and 800 in the DLC shops.

**Check of the BP price rows:** the 12 ball pages against PA `item_prices.csv`, on every game label I mapped to a version group: 93 cells agree, 0 differ.

### Other price gaps

| Gap | Verdict | Source and notes |
|---|---|---|
| TM01, TM02 and ball `no-source` values (138 in the all-generations report) | **mostly found** | BP ball and TM pages have per-game rows. **No source:** games whose column is absent (for example Legends: Arceus, and balls other than those listed for Let's Go; **unverified** whether those items are in those games at all). The 138 was counted at `c3b1276` and not re-counted |
| Colosseum and XD shop prices (now filled from Almar's) | **found** | BP Pyrite Town and Agate Village shop tables (buy), TM rows (sell). **Unverified:** how much of Almar's ~217 items per game BP covers |
| Gen 1 to 3 shop prices (ticket 110, pret) | **found** | BP `ItemPrice` rows and shop tables give shop prices, with "N/A" for not sold. pret is out (no licence) |
| Price history per version group beyond PokeAPI's rows | **found** | BP `ItemPrice` on item pages. **Unverified:** only 14 item pages read |
| Gym-badge stock, League Points, Blueberry Points, Watts, Grand Underground spheres | **found, no field** | BP shop tables and TM rows |
| Champions Victory Point prices and gifts | **partial, unverified** | BP "Victory Point" page exists (revision 4641199) with acquisition and uses sections; rows not read. Serebii is out |
| Arceus Hisuian material prices, Sootfoot offer | **already shipped / found** | BP (ADR 0005, limitations) |

## Outside the question, found on the way

Wild held items (`gaps.md`, 23 games) seem to belong to no ticket on this map. PH personal tables have item slots for Gold and Silver and Crystal (61 species each with an item), Let's Go (272 rows of species ids 1 to 809), BDSP (172) and Legends: Arceus (76). The `sv` and `za` record classes show no item slot. **Unverified:** what each slot's chance means, and whether the Let's Go and Arceus values are used in play.

## Not checked

- No `.pkl` encounter file was decoded. No PH location number was joined to a place.
- BP pages were sampled. No claim of full coverage for any game.
- Extraction size and effort were not measured.
- Sources beyond PokeAPI, PKHeX, Pokemon-XD-Code (file list only) and Bulbapedia were not searched.

## Bulbapedia revisions read

Aspiration Hill 4666537; Spring Path 4591833; Solaceon Ruins 4663867; South Province (Area One) 4664419; (Area Two) 4664420; Area Zero 4676325; Great Crater of Paldea 4664531; Zero Gate 4664535; Blueberry Academy 4679233; Canyon Biome 4664595; Mossui Town 4621905; Kitakami Wilds 4664566; Oni Mountain 4667043; Tera Raid Battle 4663345; Template:Catch/entry9 4523988; Template:Catch/entryla 4523991; Grand Underground 4663881; Spacious Cave 4666428; Trophy Garden 4684607; Oreburgh City 4692726; Deep Colosseum 4663641; List of Shadow Pokémon 4649681; Pyrite Town 4693185; Agate Village 4659192; Hoenn Route 103 4690794; Alola Route 1 4668578; Wild Zone 1 4664711; Hyperspace Lumiose 4684712; Fields of Honor 4664450; Freezington 4622568; Slippery Slope 4664471; Poké Ball 4690018; Great 4677646; Ultra 4677665; Premier 4668767; Luxury 4677745; Repeat 4677752; Timer 4691829; Dive 4652656; Nest 4677747; Net 4677749; Heal 4677750; Dusk 4677753; Quick 4677748; TM001 4606207; TM002 4606094; Victory Point 4641199.
