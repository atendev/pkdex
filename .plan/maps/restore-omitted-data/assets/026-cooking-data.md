# Cooking data and missing Mega Dimension items

Findings for [ticket 026](../tickets/026-cooking-data.md), checked 2026-12-27.

## Sources and licences

| Source | Licence | What may be taken |
| --- | --- | --- |
| Bulbapedia | CC BY-NC-SA 2.5 | Numbers, official names and game text. Its own writing stays out (map Notes) |
| PKHeX at `cd20cbe` (pinned) | GPL-3.0-or-later | Numbers only ([ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md)). [Ticket 012](../tickets/012-places-encounters-prices.md) approved reading its static, gift and trade C# tables. It did not cover the donut tables, so they are not approved yet. No text files |
| pret (`pokeemerald`, `pokeplatinum`) | No licence; approved by [ticket 016](../tickets/016-approved-no-licence-sources.md) | Numbers only. `berry_blender.c`, `pokeblock.c` and `poffin.c` exist and were not opened or compared |
| za-textport at `0eb14d7` (pinned) | MIT | Numbers and IDs only (ADR 0005). Its item names serve as join keys |

PokeAPI, `@pkmn` and Showdown: no cooking table used by pkdex comes from them, and `manifests/ids.json` (built from them) has none of the items below. Their repositories were not searched again for this ticket.

## Cooking data

All from Bulbapedia. Size is a rough measure: table cells cut from the page wikitext into JSON, then gzip -9. Built records with slugs will differ.

| Kind | Page (revision) | Shape | Rows | gzip |
| --- | --- | --- | --- | --- |
| Sandwich recipes (SV) | [Sandwich recipe](https://bulbapedia.bulbagarden.net/wiki/Sandwich_recipe) (4212003) | `{number, name, ingredients[], mealPowers[{power, type, level}], text}` | 151 | 9.5 kB |
| Sandwich ingredients (SV) | [Ingredient](https://bulbapedia.bulbagarden.net/wiki/Ingredient) (4612440) | `{item, price, flavors{}, powers{}, types{}}` | 59 | 2.1 kB |
| Meal Power rules (SV) | [Sandwich](https://bulbapedia.bulbagarden.net/wiki/Sandwich) (4668725) | `{highest, second, power}` and value thresholds | 23 | 0.3 kB |
| Meal Power effects (SV) | same | `{power, level, effect numbers}`. The page marks Egg Power incomplete | 32 lines | 0.5 kB |
| Curry Dex (SwSh) | [Curry](https://bulbapedia.bulbagarden.net/wiki/Curry) (4671300) | `{number, name, keyIngredient?, taste?, text}`. The taste is in the name | 151 | 6.7 kB |
| Curry ingredients and taste rating (SwSh) | same, and Ingredient | `{item}`, `{rating, effect numbers}` | 25 + 14 | 1.2 kB |
| Donut Flavor Powers (MD) | [Donut](https://bulbapedia.bulbagarden.net/wiki/Donut) (4546081) | `{power, level, type?, flavor, text, adjective}` | 281 | 3.0 kB |
| Donut Flavor Power effects (MD) | same, section Effects | `{power, level, effect numbers}`, by power and level | 62 lines | 0.7 kB |
| Donut kinds (MD) | same | `{name, primaryFlavor, text}` | 11 | 0.6 kB |
| Special donuts (MD) | same, section Ordering | `{name, flavors{sweet, spicy, sour, bitter, fresh}, ingredient, opens}` | 5 | 0.4 kB |
| Donut stars and butters (MD) | same, and each butter's page | `{stars, flavorScore, multiplier}`; `{item, maxBerries}` (3 for Lumiosian to 8 for Hyperspace) | 5 + 6 | under 0.3 kB (estimate) |
| Poffins (DPPt, BDSP) | [Poffin](https://bulbapedia.bulbagarden.net/wiki/Poffin) (4629830) | `{kind, flavors}`, smoothness, `{flavor, condition}`. The base level per berry comes from the flavors ticket 022 ships | 93 | 1.5 kB |
| Pokéblocks (RSE, ORAS) | [Pokéblock](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9block) (4604643) | colour and feel rules, NPC blending results, and effects as `{flavor, condition}` plus sheen; ORAS `{kind, conditions}` | 125 | 2.5 kB |
| Poké Puffs (XY, ORAS) | [Poké Puff](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Puff) (4522035) | `{level, flavor, affection}` | 17 | 0.3 kB |

Total: about 30 kB compressed, of which sandwich recipes and the Curry Dex are 16 kB.

Notes:

- **Recipes that are not tables.** Poffin and Pokéblock (RSE) results are computed from the berries used. The data is the per-berry values (the flavors already ship) and the constants. The calculation is code and stays out. Poké Puffs have no recipe: they are received, not cooked.
- **Donut ingredients** (flavors, level boost, calories of 66 berries) already have a shape in [ticket 022](../tickets/022-later-contest-berry-shape.md). PKHeX's `DonutInfo.Berries` in `DonutPocket9a.cs` holds the same kind of values for 66 items and can check them. Values were not compared row by row. `DonutInfo.Flavors` has 281 entries, matching the 281 power rows, but holds internal IDs only, no strength numbers.
- **One conflict.** The third donut star is at 350 flavor points on Bulbapedia and 360 in PKHeX (`GetDonutStarCount`).
- **Text.** The sandwich, curry and donut descriptions sit in the pages' description columns and read as game text. This was not checked against a second source, so the build ticket must.
- **Overlap.** Sandwich ingredient prices may already be covered by [ticket 012](../tickets/012-places-encounters-prices.md)'s shop prices.
- **Cross-checks not done.** pret and Serebii were not compared.

## Items pkdex lacks

Method: the 535 rows of za-textport `Raw/item_data.json`, named from its `English/items.txt`, slugged and compared with `manifests/ids.json`. 182 names do not match. 150 of them are not missing:

- 99 `TM001` to `TM099` (pkdex uses `tm01`)
- 6 Feathers (the same item IDs as the Wings) and `Upgrade` (`up-grade`), matched by eye
- 33 Hyper berries, already added by ticket 022
- 11 rows that repeat a name (10 plush rows and one Cherished Ring)

That leaves **32 items** with no record:

| Group | Items |
| --- | --- |
| Key items (23) | Key to Room 202, Super Lumiose Galette, Lab Key Card A/B/C, Pebble, Cherished Ring, Autographed Plush, Tasty Trash, Revitalizing Twig, Lida's Things, Lumiosian/Nice/Great/Amazing/Supreme/Hyperspace Butter, Hoennian Salt, Épice Noire, Arboliva Oil, Popping Candy, Important Letter, Dirty Scarf |
| Other (9) | Seed of Mastery, Mega Shard, Colorful Screw, Canari Bread, Red/Gold/Pink/Green/Blue Canari Plush |

- **Which are Mega Dimension.** The dump covers the game and the DLC together. Twelve are tied to DLC content: Canari Bread (its page says the DLC introduced it), the six butters (used to make donuts), the four special donut ingredients (Hoennian Salt, Épice Noire, Arboliva Oil, Popping Candy) and Important Letter (received in Hyperspace Lumiose). The other 20 were not sorted. Some of their pages also tag Mega Dimension. All 32 are missing either way.
- **Sources.** Each of the 32 has a Bulbapedia page with a Z-A in-game description. za-textport gives `price`, Mega Shard price, Colorful Screw price, pocket and item type, and healing (Canari Bread: price 1300, heals 100).
- **Shape.** Ordinary item records. Each plush colour has three rows in the dump (screw prices 3, 5, 8), so the build ticket must decide whether that is one item with a price list or three.
- **Seed of Mastery** is also a Legends: Arceus item, so it is probably one of the 90 Arceus items [ticket 012](../tickets/012-places-encounters-prices.md) already adds.
- **Size.** Descriptions 2.0 kB and the other fields 0.7 kB gzip, about 2.7 kB together (rough records, measured separately).
- The mega stones of the DLC all matched.

## Not covered

Aprijuice (HGSS) and Poké Beans (SM, USUM) are food data the ticket did not name. Poké Beans have a [Bulbapedia page](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Bean) (4604661, 6.9 kB of wikitext); Aprijuice was not looked up.
