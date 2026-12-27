---
type: grilling
blocked_by: [005-unread-game-files, 006-place-item-gap-sources, 016-approved-no-licence-sources]
assets: [012-places-encounters-prices-report.md]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T21:53:02Z
---

# Places, encounters and prices to add

## Question

Which newly readable or newly sourced places, encounters and prices ship, and what stays a listed gap?

From research: Decide whether PKHeX's C# static, gift and trade tables may be read, and whether a game's price covers its DLC.

## Done when

- [x] Each candidate accepted with its source or listed as a gap
- [x] New record shapes chosen

## Answer

Everything with an allowed source ships, in the shapes below. All choices were made in auto mode on 2026-12-27: (decided in auto mode) by the grilling stand-in, or (agent) while writing up. Options and reasons: [report](../assets/012-places-encounters-prices-report.md). New terms are in `CONTEXT.md`, and the two source rules are in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md), second update of 2026-12-27.

**The two questions from research** (decided in auto mode)

- PKHeX's C# static, gift and trade tables may be read, for numbers and IDs only. Names, nicknames and trainer names are dropped. The build fails on a field it does not know, and nothing is taken from a code comment.
- A game's price row covers its DLC, because a DLC adds to the same game and its shops. A price read from a DLC shop goes first.

### Shapes

Every new field is optional and left out where the source has no value. A PKHeX location number becomes a pkdex location through a checked-in join table. Existing `Encounter` rows and their required `rate` do not change.

| Record | Shape | Source |
| --- | --- | --- |
| `SpecialEncounter` (new): one Pokémon a game gives, trades or places once. `indexes/forme-special-encounters/{formeId}.json` | `{game, forme, appearance?, kind?, level?, location?, asksFor?, gender?, nature?, abilitySlot?, ivs?, statPoints?, moves?, ball?, heldItem?, teraType?, shinyLocked?, titan?}`. `kind` is `gift`, `egg`, `trade` or `static`. `ivs` is fixed values by stat, or `{perfect: n}`. `statPoints` is by stat, for Champions only | `pkhex > bulbapedia` for values; `kind`, `location` and `asksFor` from PokeAPI or Bulbapedia; Champions `bulbapedia` |
| `WildPlace` (wider): regular spawns where the game has no percent rate, or PokeAPI has no matching area. Keeps its path | adds `area?`, `appearance?`, `minLevel?`, `maxLevel?`, `scaledMinLevel?`, `scaledMaxLevel?`, `alphaMinLevel?`, `alphaMaxLevel?`, `fixedAlpha?`, `times?`, `weather?`, `terrain?`, `weights?` (by time, not percentages), `rate?` and `spot?` (a slug, for Solaceon Ruins rooms). `kind` gains `mass-outbreak` and `distortion` | new fields `bulbapedia`; existing rows keep `serebii` |
| `WildZone` (wider) | adds `minLevel?`, `maxLevel?`, `alphaMinLevel?`, `alphaMaxLevel?`, `fixedAlpha?`, `times?`, `weather?`, `gender?`, `moves?`, `rare?`, `rareShare?`, `unlock?`, and the kind `pokewalker-course`. Keeps its path | new fields `bulbapedia`; existing Z-A and Arceus rows keep `serebii`; Pokéwalker species, level, gender and moves `pkhex`, `unlock` `bulbapedia` |
| `Raid` (new). `indexes/forme-raids/{formeId}.json` | `{game, forme, appearance?, kind, map?, locations?, minStars?, maxStars?, minLevel, maxLevel, teraType?, gender?, nature?, abilitySlot?, moves?, ivs?, shiny?, scale?, dynamaxLevel?, gigantamax?, weights?}`. `kind` is `tera`, `tera-event`, `tera-seven-star`, `max-raid`, `max-raid-event`, `crystal-den` or `dynamax-adventure`. `ivs` is as in `SpecialEncounter`. `shiny` is `never` or `always`. `weights` is `[{stage?, weight, total}]` | `pkhex` |
| `EventOutbreak` (new). `indexes/forme-event-outbreaks/{formeId}.json` | `{game, forme, minLevel, maxLevel, locations?, gender?, ribbon?, weather?, shiny?, scale?}`. `ribbon` is the ID of the ribbon or mark. Rows equal in all but place are one row with every place in `locations` | `pkhex` |
| `Shop` (new). `shops/{shopId}.json` | `{id, games, location?, name?, stock: [{item, price, currency, quantity?, limit?, condition?}]}`. `condition` is structured, such as `{badges: 4}` or `{gameVersion: "1.2.0"}`, never the page's note | `bulbapedia`; za-textport checks Colorful Screw prices |
| `ItemPickup` (new). `indexes/item-pickups/{itemId}.json` | `{game, location, item, count?, hidden?}`, equal rows merged into `count`. The page's description of the spot is not taken | `bulbapedia` |
| `underground-levels.json` (new) | level range by badge count, one table for all caves | `bulbapedia` |
| `ShadowPokemon` (wider) | adds `places?`, a list of `{location, rematch?}`. One row for each set of level, gauge and moves | `location` `pkhex`; `rematch` from PokeAPI's `snag-rematch` method |
| `Forme.events` (wider) | adds `statPoints?`, `startDate?` and `endDate?` | Champions gifts: `bulbapedia > serebii` |

`currency` is one of `pokedollar`, `coin`, `battle-point`, `watt`, `league-point`, `blueberry-point`, `colorful-screw`, `victory-point`, or `sphere` with its colour and size. `Item.price` stays in Pokédollars.

A row PKHeX and another source both have ships once. `SpecialEncounter` is the full list of one-time Pokémon; it overlaps PokeAPI's `gift`, `static` and `npc-trade` rows and some of `Forme.events`, and its description says not to add them up. The same goes for `Raid` and PokeAPI's `max-raid` and `dynamax-adventure` rows.

**Raid games and weights.** A Tera raid's `game` is each game whose PKHeX minimum is not -1, or for an event, whose total is not 0 at some stage. `total` is the size of the pool the game draws from: PKHeX's total by star, map and game, or by event stage. `weight` over `total` is the chance within that pool, as PKHeX's own seed check uses it. The minimums are running sums, so they do not ship.

### Accepted

| Candidate | Result |
| --- | --- |
| Statics, gifts, eggs, fossils and trades, all games | `SpecialEncounter`. About 2,400 static and gift and 240 trade source lines, less the Shadow Pokémon that already ship |
| Dream World and Entree Forest (283), Dream Radar (26), Ranch trades (22), Gimmighoul | `SpecialEncounter`; no `location` where the game has none |
| Pokéwalker (27 courses of 6) | `WildZone`. PKHeX's course file is only a list of course names, so the unlock Watts come from Bulbapedia's Pokéwalker page. Course moves ship on the row; what a forme can learn from them belongs to [ticket 011](./011-learnset-shape.md) |
| Paldea, Kitakami and Terarium spawns | `WildPlace`, from 53 Bulbapedia pages |
| Paldea fixed spawns | Serebii's rows stay. PKHeX's 977 records check them and add what they lack where the place joins |
| Hisui spawns, with mass outbreaks and distortions where the page marks them | `WildPlace`, from 89 pages, using PokeAPI's Hisui areas. The shipped `WildZone` outbreak rows from Serebii stay: they name one of five large areas, and these name the place inside it |
| Z-A zones | `WildZone` levels, times and weather, from 57 pages |
| Great Crater of Paldea, Zero Gate, Research Stations 1 to 4, Blueberry Academy | seven `Location` records of pkdex's own, with no areas. The build fails if PokeAPI adds the same place |
| Tera raids: permanent (700), event (174), 7-star (56) | `Raid`, with every field the files hold. Only the event index and the running minimums stay out |
| Sword and Shield event raids (1,171 and 1,179), ordinary dens (2,156 and 2,151), Max Lair (273) and the 13 Crystal dens | `Raid`. PokeAPI has rows for the ordinary dens and the Max Lair, with place and level but no stars, Gigantamax, perfect IVs, ability or Max Lair moves, so PKHeX's rows ship beside them. `locations` comes from `GetNestLocations`, and den rows that differ only by den number are merged |
| Event outbreaks (12,636 records) | `EventOutbreak`. The file names the places: `MetBase` plus each set bit of `MetFlags` is a location number, 75 in all |
| Wonder Cards, Generation 3 event table, New York eggs | the Pokémon `Forme.events` lacks are added there, from PKHeX; numbers and IDs only |
| Grand Underground | level table, `unlock`, and the rare rows' `rareShare`. The seven 14.3% values are such shares |
| Backlot, and BDSP forms | encounters as PokeAPI writes Diamond and Pearl; forms use `appearance` |
| Solaceon Ruins (28 rows) | `WildPlace` with `rate` and `spot`, because the rooms do not join |
| Omega Ruby, Alpha Sapphire, shaking grass and other PokeAPI holes | encounters from Bulbapedia, checked by PKHeX's wild files. PokeAPI's row stays where it has one, and every difference is reported |
| DLC prices | 54 of 56 values. Sword and Shield's TM02 has no price in the two DLC groups |
| Ball, TM, Colosseum, XD and Generation 1 to 3 prices | `price` from Bulbapedia, only for items a shop sells or buys. pret's tables are the check and win a conflict. Shipped Almar's prices stay. No price is worked out from another |
| Shops, all games; items on the ground, all games | `Shop`, `ItemPickup`, from Bulbapedia |
| Champions Victory Point prices | `Shop`, from the held items and Mega Stones of Bulbapedia's "Shop (Champions)" page (revision 4690156, 159 item cells), with the update that added each |
| Champions first lineup and tutorial teams | `SpecialEncounter`, from Bulbapedia's "Roster Ranch" page (revision 4652526): ten to choose from, and five more for each choice |
| Champions gift Pokémon | `Forme.events`. Serebii's gift page fills what Bulbapedia lacks, as [ticket 016](./016-approved-no-licence-sources.md) allows |
| Colorful Screw prices | `Shop` rows from Bulbapedia. za-textport's 15 `PriceColorfulScrew` values check them, and fill an item Bulbapedia's table lacks |
| Poké Spots in XD | already ship: PokeAPI has the three spots with three species each |
| 137 Arceus item numbers | Bulbapedia's index list names all 137. The 90 unrecorded items and 43 recipes get records with `name` and `introducedIn`. `category` stays required: each gets one of PokeAPI's existing categories in a checked-in table, as `tables/drop-materials.json` does today, and `pocket` follows from it. A key item or recipe that fits no other category is `gameplay`. Dire Hit and Snowball link to the existing items if they are the same item, the key item gets its own ID, and Strange Ball links to its record as unreleased |
| Suicune in Deep Colosseum, Murkrow's rematch | second `ShadowPokemon` rows. PKHeX has Suicune three times but with two move sets, so two rows: Surf at Realgam Tower and The Under, Hydro Pump at Deep Colosseum. Murkrow's two rows differ in heart gauge, 6,000 and 7,000; only a PKHeX comment calls the second a rematch, so it is not marked. No other Shadow Pokémon varies. The description says a game can have two rows for one forme |
| Trainers, all games | accepted, from Bulbapedia's trainer tables and, for Z-A, za-textport's 3,557 trainers, in a `trainers/` folder outside the default import. The shape has its own ticket |

The two dataset-wide notes that trades and one-time Pokémon are missing are out of date: PokeAPI has them for every main game up to Sword and Shield, except trades in X, Y, Omega Ruby and Alpha Sapphire. The build ticket rewrites them.

### Listed gaps, for `docs/limitations.md`

- Encounter rates for Legends: Arceus, Z-A and Paldea (Paldea has weights only), and for the visible Grand Underground spawns, including the eight unexplained 5% rows.
- What the Grand Underground files' slots mean, and the size of the statue effects.
- Where each Tera raid den is, and when an event raid or event outbreak ran.
- Which first Pokémon in Champions leads to which tutorial team.
- Encounters at Zero Gate. The Great Crater's list is incomplete on its page.
- Places in Mega Dimension: levels only.
- Wild held items for Let's Go: PKHeX has numbers, but nothing confirms the game uses them. The Sword, Shield, Scarlet and Violet DLC games, Z-A, Mega Dimension and Champions have no source. Arceus has no held items, so its numbers never ship as such.
- Any PKHeX location number that joins to no place: the row ships without `location`.

### Not shipped

| Item | Reason |
| --- | --- |
| Pokémon GO files | Not a pkdex game |
| Wild encounters in Champions | Pokémon are recruited; there is no wild list to fill |
| Clothing, poses, icons, songs and real-money prices in Champions | Not items pkdex holds; not a game currency |
| Honey Tree "None" | 100 less the other rows |
| pret base prices of items no shop sells | Not a shop price; the sell price is Bulbapedia's |
| Beni's Sootfoot offer | One character's own trade, not a shop price |
| PKHeX trainer names, nicknames, TIDs and PIDs | Text, or save-file details |

### To check while building

Research sampled pages and decoded no file, so these can still turn into gaps: page coverage per game, shaking grass, the Grand Underground's 0-badge and National Pokédex levels and unlocks, whether distortion rows are marked, the chance and step count of each Pokéwalker slot on Bulbapedia's course pages, the Victory Point cost of recruiting and training, and the Champions gift rows. No size was measured. A research ticket measures the rows and size of shops, pickups, places and trainers before [Package size and loading](./014-package-size.md).
