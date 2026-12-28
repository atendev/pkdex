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

- [ ] Record shapes chosen
- [ ] Donut threshold, PKHeX table and plush rows settled

## Draft answer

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
| `curries` | `curries` (151) `{number, name, keyIngredient?, taste?, text}`; `ingredients` `{item, rarity}`; `ratings` (5) `{id, name, hpShare, restoresPp?, curesStatus?, sociability, spawnPercent, experienceRank}`; `portions` `{small, large}` as forme IDs; `gifts` `{item, weight, locations}` and the gift chance by friendship |
| `donuts` | `powers` (281) `{power, level, type?, flavor, text, adjective}`; `effects` by power and level; `kinds` (11) `{name, primaryFlavor?, text}`; `special` (5) `{name, flavors, ingredient, opens}`; `stars` (5) `{stars, flavorScore, multiplier}`; `butters` (6) `{item, maxBerries}`; `powerRules`: budget by total flavor, budget by single flavor, level chances by budget, and the rainbow bonus (1 point per flavor, at most 9), from `serebii` |
| `poffins` | flavor weakening pairs, tie order, cook-time base 60, level cap (99, or 100 in Brilliant Diamond and Shining Pearl), kinds and what makes them, foul rule, smoothness rule numbers, sheen cap, liked-flavor multiplier, flavor to condition, the gift Mild Poffin |
| `pokeblocks` | Ruby, Sapphire and Emerald: the same pairs and tie order, colours by number and strength of flavors, black rule, speed base 333, feel numbers, NPC Berry choices and NPC accuracy. Omega Ruby and Alpha Sapphire: points by kind, by condition total and by affection, and `{item, color, plusChance}`, where `plusChance` is an ordered label from `very-low` to `guaranteed` |
| `poke-puffs` | levels and supreme kinds with `affection`, fullness per puff and per bite, limit of 100, the 7 species that cannot eat them |
| `aprijuice` | Apricorn flavors by item, flavor to Pokéathlon stat, the constants, 13 taste messages `{rank, min, max, text}` |
| `poke-beans` | 3 varieties `{id, name, colors: 7, 7 or 1, affection, fullness, plainBeansExchange, crateMinutes}`, limits, café and bottle numbers, the 8 species that cannot eat them |

- Non-Berry ingredient values live in the food's file by item ID, because they mean nothing without its rules. Berry values stay on `Item.berry` ([ticket 022](./022-later-contest-berry-shape.md)). Prices stay in `Item.price`.
- Bean colours have no effect and no official name, so they are only counted. Beans are not items.
- Everything is `bulbapedia` except `powerRules`. pret checks the Ruby, Sapphire, Emerald, Diamond, Pearl and Platinum constants (`berry_blender.c`, `pokeblock.c`, `poffin.c`, not opened yet), and its number wins, as ticket 016 says.

### Items: 43 new records

The 32 missing names become 43 records (agent): 26 names give one each, the five plush colours 15 and Cherished Ring 2. Seed of Mastery is one of them only if [ticket 012](./012-places-encounters-prices.md) has not already made its Legends: Arceus record; there is one record for both games.

- Ordinary item records: `name` and `flavorText` from Bulbapedia, `price` and healing from za-textport, `category` from a checked-in table as in ticket 012, `introducedIn` 9 (8 for Seed of Mastery). Each page's availability row decides between `legends-za` with its DLC and `mega-dimension` alone. The build fails if a new item has neither.
- **Plush:** `red-canari-plush-lv-1` and so on, all named "Red Canari Plush", with `level` 1 to 3 and `plushEffect`, the effect's numbers. The ID suffix is pkdex's own. Effect numbers come from Bulbapedia, then Serebii, which lists all five colours.
- **Cherished Ring:** `cherished-ring-1` and `cherished-ring-2` (za-textport 2596 and 2612), each with its own text. The docs name each one's side mission.
- **Lookup by name:** a name that matches several records matches none of them, for current names as for old ones ([ticket 013](./013-battle-values-rules.md)). Use the ID, or filter the list by name. The plushes and rings are the test cases.
- **Screw prices** stay `Shop` rows (3, 5, 8). A level the shop does not sell gets no row, even where za-textport holds a number. Red level 1, a story gift, is the known case. This narrows ticket 012's rule that za-textport fills missing prices.

### Build conditions

- Leave out the table of Pokéblock results with NPCs only if the shipped constants reproduce it. Rows that fail ship.
- Check sandwich, curry, donut and Aprijuice text against a second source, so no wiki prose ships. Text that fails is left out and listed.
- Each Serebii chance row must add up to 100, give or take rounding.
- Look on Serebii for the curry experience amounts, and in pret `pokeheartgold` for the Aprijuice stand's price and drinks, before listing them as gaps.
- Measure again: the 31 kB compressed (cooking about 30, Aprijuice and beans 1.4) leaves out Serebii's rules, curry gifts and portions.

### Gaps for `docs/limitations.md`

Curry experience amounts (labels only), exact Pokéblock + odds, Poffin smoothness bonus by friendship or stirring, Egg Power details Bulbapedia marks incomplete, how a donut's powers are picked beyond Serebii's rules, the 8 Aprijuice phrase fragments, and the stand's price and drinks.

### Not shipped

Mixing calculations (they follow from the constants), Poké Puff visitor chances (the page calls them approximations from observation), curry encounter weights (only in a linked spreadsheet), wiki colour names for beans, and the wiki's own prose.

## Handoff

Branch `t3/cooking-data-missing-za-items`, last commit `wip: draft the cooking data and Z-A item shapes`. Stopped for context size, not for a usage limit.

**Done:** facts checked, one grilling round answered (14 questions, none needs the user), draft answer, decision report, `CONTEXT.md` terms, ADR 0005 update. No audit has run: 0 of 5 rounds used, no open or declined problems.

**Left, in order:**

1. Check the draft against its sources where it goes past what was read: Pokéblock, Poffin and Aprijuice constants, and `count` rows in the tables. The page revisions are in the two findings files.
2. Run `council-audit` (Claude and Gemini had quota; GPT had 17 Copilot credits, below its floor of 20).
3. Rename `## Draft answer` to `## Answer`, tick Done when, delete this section, fill `## Audit` in the report.
4. Commit without co-author lines, push without forcing. Leave `map.md` alone. Return `DONE` to the master.

**Return with DONE:**

- Decision: cooking data ships as one file per food in `data/cooking/`; the third donut star is 350; PKHeX's donut Berry table is a build check; the 32 missing Z-A names become 43 items, with each plush level its own item.
- Surfaced: "Restaurant, cafe and stall food, and sandwich piece limits: sources and size" (research, not blocked): Paldea meals with Meal Powers, Alola malasadas and cafe drinks, Kalos Juice Shoppe, Z-A food, and pieces per sandwich ingredient. The last four food places come from memory and need checking.

**Decisions:** all in the draft answer and the [report](../assets/027-cooking-data-shape-report.md).

**Lead:** a code search of `pokeheartgold` finds Aprijuice in `src/field/scrcmd_pokemon_misc.c`, `src/party.c` and `src/pokemon.c`. None was opened.

**Read first:** this ticket, the report, [026 findings](../assets/026-cooking-data.md), [028 findings](../assets/028-aprijuice-pokebean-data.md).
