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

- [ ] Each candidate accepted with its source or listed as a gap
- [ ] New record shapes chosen

## Draft answer

Everything with an allowed source ships, in the shapes below. All choices were made in auto mode on 2026-12-27: (decided in auto mode) by the grilling stand-in, or (agent) while writing up. Options and reasons: [report](../assets/012-places-encounters-prices-report.md). New terms are in `CONTEXT.md`, and the two source rules are in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md), second update of 2026-12-27.

**The two questions from research** (decided in auto mode)

- PKHeX's C# static, gift and trade tables may be read, for numbers and IDs only. Names, nicknames and trainer names are dropped. The build fails on a field it does not know, and nothing is taken from a code comment.
- A game's price row covers its DLC, because a DLC adds to the same game and its shops. A price read from a DLC shop goes first.

### Shapes

Every new field is optional and left out where the source has no value. Existing `Encounter` rows and their required `rate` do not change.

| Record | Shape | Source |
| --- | --- | --- |
| `SpecialEncounter` (new): one Pokémon a game gives, trades or places once | `{game, forme, appearance?, kind?, level?, location?, asksFor?, gender?, nature?, abilitySlot?, ivs?, moves?, ball?, heldItem?, teraType?, shinyLocked?, titan?}`. `kind` is `gift`, `egg`, `trade` or `static`. `ivs` is fixed values by stat, or `{perfect: n}` | `pkhex > bulbapedia` for values; `kind`, `location` and `asksFor` from PokeAPI or Bulbapedia |
| `WildPlace` (wider): regular spawns where the game has no percent rate, or PokeAPI has no matching area | adds `area?`, `appearance?`, `minLevel?`, `maxLevel?`, `scaledMinLevel?`, `scaledMaxLevel?`, `alphaMinLevel?`, `alphaMaxLevel?`, `fixedAlpha?`, `times?`, `weather?`, `terrain?`, `weights?` (by time, not percentages), `rate?` and `spot?` (a slug, for Solaceon Ruins rooms). `kind` gains `mass-outbreak` and `distortion` | new fields `bulbapedia`; existing rows keep `serebii` |
| `WildZone` (wider) | adds `minLevel?`, `maxLevel?`, `alphaMinLevel?`, `alphaMaxLevel?`, `fixedAlpha?`, `times?`, `weather?`, `gender?`, `rare?`, `rareShare?`, `unlock?`, and the kind `pokewalker-course` | `bulbapedia`; Pokéwalker `pkhex` |
| `Raid` (new) | `{game, forme, map?, stars?, level?, teraType?, abilitySlot?, moves?, perfectIvs?, weight?, event?, sevenStar?}` | `pkhex` |
| `EventOutbreak` (new) | `{game, forme, minLevel, maxLevel, weather?, shiny?, scale?}`, equal rows merged | `pkhex` |
| `Shop` (new) | `{id, games, location?, name?, stock: [{item, price, currency, quantity?, limit?, condition?}]}`. `condition` is structured, such as `{badges: 4}`, never the page's note | `bulbapedia` |
| `ItemPickup` (new) | `{game, location, item, count?, hidden?}`, equal rows merged into `count`. The page's description of the spot is not taken | `bulbapedia` |
| `underground-levels.json` (new) | level range by badge count, one table for all caves | `bulbapedia` |
| `ShadowPokemon` (wider) | adds `place?` and `rematch?` | `pkhex` |

`currency` is one of `pokedollar`, `coin`, `battle-point`, `watt`, `league-point`, `blueberry-point`, `colorful-screw`, `victory-point`, or `sphere` with its colour and size. `Item.price` stays in Pokédollars.

A row PKHeX and another source both have ships once. `SpecialEncounter` is the full list of one-time Pokémon; it overlaps PokeAPI's `gift`, `static` and `npc-trade` rows and some of `Forme.events`, and its description says not to add them up.

### Accepted

| Candidate | Result |
| --- | --- |
| Statics, gifts, eggs, fossils and trades, all games | `SpecialEncounter`. About 2,400 static and gift and 240 trade source lines, less the Shadow Pokémon that already ship |
| Dream World and Entree Forest (283), Dream Radar (26), Ranch trades (22), Gimmighoul | `SpecialEncounter`; no `location` where the game has none |
| Pokéwalker (27 courses of 6) | `WildZone`, with course unlocks in the same file as the courses. Moves belong to [ticket 011](./011-learnset-shape.md) |
| Paldea, Kitakami and Terarium spawns | `WildPlace`, from 53 Bulbapedia pages |
| Paldea fixed spawns | Serebii's rows stay. PKHeX's 977 records check them and add what they lack where the place joins |
| Hisui spawns, with mass outbreaks and distortions where the page marks them | `WildPlace`, from 89 pages, using PokeAPI's Hisui areas |
| Z-A zones | `WildZone` levels, times and weather, from 57 pages |
| Great Crater of Paldea, Zero Gate, Research Stations 1 to 4, Blueberry Academy | seven `Location` records of pkdex's own, with no areas. The build fails if PokeAPI adds the same place |
| Tera raids: permanent (700), event (174), 7-star (56) | `Raid`. `RandRate` ships as `weight` |
| Sword and Shield event raids (1,171 and 1,179), and the 13 Crystal dens | `Raid`. Ordinary dens and the Max Lair stay PokeAPI's encounter rows; PKHeX's files check them |
| Event outbreaks (12,636 records) | `EventOutbreak`, with no place |
| Wonder Cards, Generation 3 event table, New York eggs | the Pokémon `Forme.events` lacks are added there; numbers and IDs only |
| Grand Underground | level table, `unlock`, and the rare rows' `rareShare`. The seven 14.3% values are such shares |
| Backlot, and BDSP forms | encounters as PokeAPI writes Diamond and Pearl; forms use `appearance` |
| Solaceon Ruins (28 rows) | `WildPlace` with `rate` and `spot`, because the rooms do not join |
| Omega Ruby, Alpha Sapphire, shaking grass and other PokeAPI holes | encounters from Bulbapedia, checked by PKHeX's wild files. PokeAPI's row stays where it has one, and every difference is reported |
| DLC prices | 54 of 56 values. Sword and Shield's TM02 has no price in the two DLC groups |
| Ball, TM, Colosseum, XD and Generation 1 to 3 prices | `price` from Bulbapedia, only for items a shop sells or buys. pret's tables are the check and win a conflict. Shipped Almar's prices stay. No price is worked out from another |
| Shops, all games; items on the ground, all games | `Shop`, `ItemPickup` |
| 137 Arceus item numbers | Bulbapedia's index list names all 137. The 90 unrecorded items and 43 recipes get records with `name` and `introducedIn`. Dire Hit and Snowball link to the existing items if they are the same item, the key item gets its own ID, and Strange Ball links to its record as unreleased |
| Suicune in Deep Colosseum, Murkrow's rematch | second `ShadowPokemon` rows. The description says a game can have two rows for one forme |
| Trainers, all games | accepted, in a `trainers/` folder outside the default import. The shape has its own ticket |

The two dataset-wide notes that trades and one-time Pokémon are missing are out of date: PokeAPI has them for every main game up to Sword and Shield, except trades in X, Y, Omega Ruby and Alpha Sapphire. The build ticket rewrites them.

### Listed gaps, for `docs/limitations.md`

- Encounter rates for Legends: Arceus, Z-A and Paldea (Paldea has weights only), and for the visible Grand Underground spawns, including the eight unexplained 5% rows.
- What the Grand Underground files' slots mean, and the size of the statue effects.
- Where each Tera raid den is, and where an event outbreak happened.
- Encounters at Zero Gate. The Great Crater's list is incomplete on its page.
- Places in Mega Dimension: levels only.
- Wild held items for Let's Go: PKHeX has numbers, but nothing confirms the game uses them. The Sword, Shield, Scarlet and Violet DLC games and Z-A have no source. Arceus has no held items, so its numbers never ship as such.
- Any PKHeX location number that joins to no place: the row ships without `location`.

### Not shipped

| Item | Reason |
| --- | --- |
| Pokémon GO files | Not a pkdex game |
| Honey Tree "None" | 100 less the other rows |
| pret base prices of items no shop sells | Not a shop price; the sell price is Bulbapedia's |
| Beni's Sootfoot offer | One character's own trade, not a shop price |
| PKHeX trainer names, nicknames, TIDs and PIDs | Text, or save-file details |

### To check while building

Research sampled pages and decoded no file, so these can still turn into gaps: page coverage per game, shaking grass, the Grand Underground's 0-badge and National Pokédex levels and unlocks, Victory Point rows, and whether distortion rows are marked. No size was measured. A research ticket measures the rows and size of shops, pickups, places and trainers before [Package size and loading](./014-package-size.md).

## Handoff

Branch `t3/places-encounters-prices-data`; the SHA is the `wip:` commit that adds this section. Auto mode is on, turned on by the user on 2026-12-27. The user gave no answers on this ticket.

**Done:** grilling (one round, `opus` stand-in, frontier empty), draft answer above, report, `CONTEXT.md` terms, ADR 0005's second update of 2026-12-27.

**Left, in order:**

1. Run `council-audit` on the draft answer with the question, `## Done when`, the map's Notes and Decisions. No round has run, so all five remain. No seat has a verdict and nothing was declined.
2. Fix blocking problems. Write the audit section of the report.
3. Run `bun run docs:check`; it was not run.
4. Rename `## Draft answer` to `## Answer`, tick `## Done when`, delete this section, commit, push, and return `DONE`. Leave `map.md` alone.

**Decisions line for the report:** Everything with an allowed source ships: new records for one-time Pokémon, raids, event outbreaks, shops and item pickups, wider place and zone rows, seven pkdex-owned Paldea places; PKHeX's C# tables may be read; a game's price covers its DLC; trainers get their own ticket.

**Surfaced tickets to return:**

- Measure places, shops, pickups and trainers (row counts, page coverage, compressed size, and the "To check while building" list) | research | no blocker | must block Package size and loading
- Trainer records (shape, rematches, starter-dependent teams, double battles, za-textport's 3,557 Z-A trainers) | grilling | blocked by the research ticket

**Read first:** this file, `../assets/012-places-encounters-prices-report.md`, then `../assets/006-place-item-gap-sources.md` only if a seat disputes a source.
