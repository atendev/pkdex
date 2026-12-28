---
type: grilling
blocked_by: [026-cooking-data, 028-aprijuice-pokebean-data]
claimed_by: wfm-restore-omitted-data-master-1798404363
assets: [../assets/027-cooking-data-shape-report.md]
claimed_at: 2026-12-28T01:23:23Z
---

# How cooking data and the missing Z-A items ship

## Question

What shape do the cooking data and the items found by [ticket 026](./026-cooking-data.md) take, including the donut star threshold (350 or 360), reading PKHeX's donut table and plush rows? Include what [ticket 028](./028-aprijuice-pokebean-data.md) finds.

## Done when

- [x] Record shapes chosen
- [x] Donut threshold, PKHeX table and plush rows settled

## Answer

Everything tickets [026](./026-cooking-data.md) and [028](./028-aprijuice-pokebean-data.md) found ships, in the shapes below. Decided in auto mode on 2026-12-27 by the grilling stand-in, or (agent) while writing up. Options, reasons and audit: [report](../assets/027-cooking-data-shape-report.md).

### The three named questions (decided in auto mode)

- **Donut stars: 350.** The steps are 120, 240, 350, 700 and 960 total flavor, from Bulbapedia's [Donut](https://bulbapedia.bulbagarden.net/wiki/Donut) page (revision 4546081). PKHeX's 360 is a hand-written C# rule, not a game table, so ADR 0005's "raw table wins" does not apply. Serebii's Flavor Power budget by total flavor also has a step at 350, and its 360 step is on single flavors. That supports 350 but does not prove it, and the schema docs say so and name the 360.
- **PKHeX's donut table: read as a check.** `DonutInfo.Berries` in `DonutPocket9a.cs` at `cd20cbe` may be read for numbers only. All 66 Berries match Bulbapedia on five flavors, level boost and calories (compared in full on 2026-12-27). A later difference fails the build until `exceptions/history-conflicts.json` records it, and then PKHeX's number ships. The `Flavors` hashes, the star rule, the other code and the text files are not read. [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) has the update.
- **Plush rows: 15 items.** Each colour's three rows have their own item number, effect number and game description, and `flavorText` allows one text per version group. So each level is an item.

### Files (decided in auto mode)

`data/cooking/{food}.json`, one per food, outside the default import. A file, or a block or row where games differ, names its `versionGroups`. `text` is always game text and `name` an official name. Where text differs by game it is `[{text, versionGroups}]`. `effects` are named numbers per level, such as `{level: 1, multiplier: 1.1}`, never the wiki's sentences.

| File | Holds |
| --- | --- |
| `sandwiches` | `recipes` (151) `{number, name, ingredients, mealPowers: [{power, type?, level}], text}`; `ingredients` (59) `{item, flavors, powers, types}`, negatives kept, none on the unobtainable Baguette; `rules`: flavor pair bonuses (20), level thresholds (3), flavor and type tie orders, which power takes which type, the Herba Mystica rules, 30 minutes, at most ten ingredients and seasonings; `powers` `{id, name, effects}` |
| `curries` | `curries` (151) `{number, name, keyIngredient?, taste?, text}`; `ingredients` `{item, rarity}`, key ingredients (25) and Berries (53); friendship and base experience numbers (6 × ingredient rarity + total Berry rarity, at most 50); `ratings` (5) `{id, name, hpShare, restoresPp?, curesStatus?, sociability, spawnPercent, experienceRank}`; `portions` `{small, large}` as forme IDs; `gifts` `{item, weight, locations}` and the gift chance by friendship for the player's own Pokémon |
| `donuts` | `powers` (281) `{power, level, type?, flavor, text, adjective}`; `effects` by power and level; `kinds` (11) `{name, primaryFlavor?, text}`; `special` (5) `{name, flavors, ingredient, opens}`; `stars` (5) `{stars, flavorScore, multiplier}`; `butters` (6) `{item, maxBerries}`; `powerRules`: budget by total flavor, budget by single flavor, level chances by budget, and the rainbow bonus (1 point per flavor, at most 9), from `serebii` |
| `poffins` | flavor weakening pairs, tie order, cook-time base 60, level cap (99, or 100 in Brilliant Diamond and Shining Pearl), kinds and what makes them, foul rules, smoothness rule numbers with the floor and the stirring bonus, sheen cap, liked and disliked flavor multipliers (1.1 and 0.9), flavor to condition, the gift Mild Poffin (Diamond, Pearl, Platinum), and the 10 Poffins Platinum's Veilstone store sells `{flavors, smoothness, price}` |
| `pokeblocks` | Ruby, Sapphire and Emerald: the same pairs and tie order, colors by number and strength of flavors, black rules, speed base 333, feel numbers, sheen cap, liked and disliked flavor changes (10%), NPC and Blend Master Berry choices and NPC accuracy. Omega Ruby and Alpha Sapphire: points by kind, by condition total and by affection, the color rule (four Berry colors make Rainbow), and `{item, color, plusChance}`, where `plusChance` is an ordered label from `very-low` to `guaranteed` |
| `poke-puffs` | levels and supreme kinds with `affection`, fullness per puff and per bite, limit of 100, the 7 species that cannot eat them |
| `aprijuice` | Apricorn flavors by item, flavor to Pokéathlon stat, tie order, the constants, 13 taste rows `{rank, min, max, messages: [{flavor, text}]}`, five messages each, and the stand: 5 default drinks `{flavors, mildness, priceBase}` and the price numbers, from `pret` |
| `poke-beans` | 3 varieties `{id, name, colors: 7, 7 or 1, affection, fullness, plainBeansExchange, crateMinutes}`, limits, café and bottle numbers, the 8 species that cannot eat them |

- Non-Berry ingredient values live in the food's file by item ID, because they mean nothing without its rules. Berry values stay on `Item.berry` ([ticket 022](./022-later-contest-berry-shape.md)). Prices stay in `Item.price`.
- Bean colours have no effect and no official name, so they are only counted. Beans are not items.
- Everything is `bulbapedia` except `powerRules` and the values marked pret below. pret checks the Ruby, Sapphire, Emerald, Diamond, Pearl and Platinum constants, and its number wins, as ticket 016 says.

### What pret's code settles (agent, read on 2026-12-27)

- **Gold Pokéblock: a flavor above 50**, not "50 or higher" as Bulbapedia's [Pokéblock](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9block) page also says (`CalculatePokeblockColor` in pokeemerald `berry_blender.c`, `d2e25d2`, and the same rule in `Blender_GetPokeblockColor` in pokeruby `berry_blender.c`, `5784633`, which covers Ruby and Sapphire). White and gray are decided before gold.
- **Black Pokéblock:** in the same two functions, also when all five flavors are 0 or four or more are negative, which Bulbapedia leaves out. A Foul Poffin has the same second rule in Platinum.
- **Poffin smoothness never goes below 15** in Platinum, where Bulbapedia gives 6 as the lowest (`ov83_0223FFD4` in pokeplatinum `ov83_0223F7F4.c`, `458f659`). The floor ships for Platinum only: Diamond, Pearl and the remakes were not checked. The same function gives the stirring bonus for Platinum: sparkles, number of players, at most 10.
- **Platinum's Poffins for sale** cost 6400 each (`veilstone_store_b1f/scripts.s`). Bulbapedia supplies the level (32) and smoothness (20).
- **The Aprijuice stand** (pokeheartgold `8b64f1e`): five default drinks are in `asm/unk_02031B0C.s` at `_020F6902`, eight bytes each. The price in `ScrCmd_741` is `priceBase / 10 + 2 × total flavor`, kept between 100 and 5000. `priceBase` is pkdex's own name, because pret does not name that number. The stand has three places. Each sells another Trainer's drink if one is stored, or else the default drink number `(weekday + 2 × place) % 5`.
- The two differences from Bulbapedia (gold and the smoothness floor) go into `exceptions/history-conflicts.json`. [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) lists the files read.

### Items: 43 new records

The 32 missing names become 43 records (agent): 26 names give one each, the five plush colours 15 and Cherished Ring 2. Seed of Mastery is one of them only if [ticket 012](./012-places-encounters-prices.md) has not already made its Legends: Arceus record; there is one record for both games.

- Ordinary item records: `name` and `flavorText` from Bulbapedia, `price` and healing from za-textport, `category` from a checked-in table as in ticket 012, `introducedIn` 9 (8 for Seed of Mastery). Each page's availability row decides between `legends-za` with its DLC and `mega-dimension` alone. The build fails if a new item has neither.
- **Plush:** `red-canari-plush-lv-1` and so on, all named "Red Canari Plush", with `level` 1 to 3 and `plushEffect`, one named field per color: red `{expBonus: 0.05, 0.1, 0.15}`, gold `{prizeMultiplier: 1.15, 1.299, 1.5}` (prize money and medal conversion), pink `{smallCrystalShards, largeCrystalShards}` as `{min, max}` (2 to 4 and 8 to 12 at level 1), green `{playerHp: 150, 200, 250}` and blue `{catchBonus: 0.1, 0.2, 0.35}`. Each item holds its own level's number. The ID suffix is pkdex's own. Effect numbers come from Bulbapedia, then Serebii, which lists all five colours.
- **Cherished Ring:** `cherished-ring-1` and `cherished-ring-2` (za-textport 2596 and 2612), each with its own text. The docs name each one's side mission.
- **Lookup by name:** a name that matches several records matches none of them, for current names as for old ones ([ticket 013](./013-battle-values-rules.md)). Use the ID, or filter the list by name. The plushes and rings are the test cases.
- **Screw prices** stay `Shop` rows (3, 5, 8). A level the shop does not sell gets no row, even where za-textport holds a number. Red level 1, a story gift, is the known case. This narrows ticket 012's rule that za-textport fills missing prices.

### Build conditions

- Leave out the table of Pokéblock results with NPCs only if the shipped constants reproduce it. Rows that fail ship.
- Check sandwich, curry, donut and Aprijuice text against a second source, so no wiki prose ships. Text that fails is left out and listed.
- Each Serebii chance row must add up to 100, give or take rounding.
- Look on Serebii for how the taste rating and level change curry experience before listing it as a gap.
- Check pret `pokediamond` for the smoothness floor and the four-negatives rule before shipping either for Diamond and Pearl.
- Measure again: the 31 kB compressed (cooking about 30, Aprijuice and beans 1.4) leaves out Serebii's rules, curry gifts, portions and Berry rarity, and the pret values.

### Gaps for `docs/limitations.md`

How the taste rating and level change curry experience (labels only), how cooking decides the taste rating, the curry gift chance for other Trainers' Pokémon (tied to sociability, no numbers), exact Pokéblock + odds, the Poffin smoothness bonus by friendship in the remakes, Egg Power details Bulbapedia marks incomplete, how a donut's powers are picked beyond Serebii's rules, and the 8 Aprijuice phrase fragments.

### Left to a new research ticket

Restaurant, café and stall food, and how many pieces a sandwich ingredient puts on the bread. No page read so far lists them, so their shape waits for the sources.

### Not shipped

Mixing calculations (they follow from the constants), Poké Puff visitor chances (the page calls them approximations from observation), curry encounter weights (only in a linked spreadsheet), wiki colour names for beans, and the wiki's own prose.
