# Battle Café, Battle Buffet and Mauville Food Court rewards

Findings for [ticket 038](../tickets/038-cafe-buffet-rewards.md), checked 2026-12-27.

## Sources and licences

| Source | Licence | What may be taken |
| --- | --- | --- |
| Bulbapedia [Battle Café](https://bulbapedia.bulbagarden.net/wiki/Battle_Caf%C3%A9) (revision 4664546), [Battle Buffet](https://bulbapedia.bulbagarden.net/wiki/Battle_Buffet) (4680296), [Mauville Food Court](https://bulbapedia.bulbagarden.net/wiki/Mauville_Food_Court) (4671769) | CC BY-NC-SA 2.5 | Numbers, official names and game text. Its own writing stays out (map Notes) |
| Serebii [Sun/Moon Battle Buffet](https://www.serebii.net/sunmoon/battlebuffet.shtml), [ORAS food court](https://www.serebii.net/omegarubyalphasapphire/foodcourt.shtml), Galar [Motostoke](https://www.serebii.net/pokearth/galar/motostoke.shtml), [Hammerlocke](https://www.serebii.net/pokearth/galar/hammerlocke.shtml), [Wyndon](https://www.serebii.net/pokearth/galar/wyndon.shtml) | No licence; approved by [ticket 016](../tickets/016-approved-no-licence-sources.md) | New numbers only, never text. Used here as a check |

## What exists

Sizes are gzip -9 of compact JSON, typed from the pages with item slugs. Built records will differ.

| Place (games) | Shape | Rows | gzip |
| --- | --- | --- | --- |
| Battle Café (SwSh) | `{location, items[]}`: one item per win, one win a day | 3 towns, 21 items each | about 0.25 kB |
| Battle Buffet (SM, USUM) | `{fee: 1200, turns: 10, servings: 1 to 5, dishes[{name, multiplier, depletion}], rewards[{minScore, item}], queen{}, dailyLimit{by game}}` | 9 dishes, 4 reward tiers | about 0.4 kB |
| Mauville Food Court (ORAS) | `{course, price, turns, battleStyle, unlock, timesPerDay: 1, onTime[{item, count}], allOneTurn}`, where `allOneTurn` is one item, a random `oneOf` list, or items marked by game | 3 courses | about 0.35 kB |

Total: under 1 kB compressed (0.9 kB together). All 38 reward items already have IDs in `manifests/ids.json`.

- **Café.** 23 items in all. Bulbapedia limits only Exp. Candy by town: XS in Motostoke; S in Motostoke and Hammerlocke; M in Hammerlocke and Wyndon; L in Wyndon. The other 19 are listed for every town.
- **Buffet.** Score is servings times the dish's multiplier: 50 or more gives Max Revive, 35 to 49 HP Up, 25 to 34 Big Mushroom, under 25 Honey. One item a day. Sun and Moon allow one meal a day; Ultra Sun and Ultra Moon lift that. A dish holds 1 to 5 servings. After the player is Champion and has dined five times, the buffet queen appears until beaten: the meal is free, gives no item, and a score of 50 or more wins. Serebii names the same four items; the score tiers rest on Bulbapedia.
- **Food Court.** Finishing in exactly the set turns gives the first reward; also beating every trainer in one turn gives the second. Village Sub Combo (1,000, 5 turns): Nugget, then one of the Figy, Wiki, Mago, Aguav or Iapapa Berries. Magnemite Croquette (5,000, 6 turns): Pearl String, then Metal Powder. Mauville Ramen Bowl (10,000, 8 turns): 2 Big Nugget, then Deep Sea Tooth (OR) or Deep Sea Scale (AS). Each course can be done once a day. The Croquette opens after the Rain Badge and the Ramen Bowl after the Delta Episode. Serebii agrees on turns and items.

## Gaps

- **Café drop odds: cannot be had.** Bulbapedia says only "randomly chosen". Serebii's town pages give no odds, and one web search found none. The reward list ships without odds.
- **Odds for the Food Court Berry and the Buffet's dish queue: cannot be had from the pages read.** Bulbapedia says both are random and gives no numbers. Both go in `docs/limitations.md`.

## Where Serebii differs on the Café

Serebii's town pages list fewer items (16 to 18 a town) and differ in two places. Bulbapedia is the better list; the difference goes in `docs/limitations.md`.

| Serebii says | Bulbapedia says |
| --- | --- |
| Motostoke also gives Exp. Candy M | M is Hammerlocke and Wyndon only |
| Wyndon gives Exp. Candy XL | Not on the Café page, and its [Exp. Candy](https://bulbapedia.bulbagarden.net/wiki/Exp._Candy) page says XL comes only from 5-star raids |

## Not counted here

The three pages also list these places' trainers and their teams. They are trainer battles, so they belong to [ticket 019](../tickets/019-trainer-records.md)'s records. Whether ticket 019's size estimate counted them was not checked.
