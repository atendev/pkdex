# Poké Pelago and Pokémon Refresh data beyond beans

Findings for [ticket 031](../tickets/031-pelago-refresh-data.md), checked 2026-12-27. Bean values and limits, the bean exchange, Bean Bottles and the species that cannot eat beans are in [028](./028-aprijuice-pokebean-data.md) and are not repeated.

## Sources and licences

| Source | Licence | Read | What may be taken |
| --- | --- | --- | --- |
| Bulbapedia [Poké Pelago](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Pelago) (4678821), [Pokémon Refresh](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Refresh) (4475268), [Petting](https://bulbapedia.bulbagarden.net/wiki/Petting) (4672683), [Affection](https://bulbapedia.bulbagarden.net/wiki/Affection) (4556952), [Mohn/Quotes](https://bulbapedia.bulbagarden.net/wiki/Mohn/Quotes) (4487017) | CC BY-NC-SA 2.5 | the pages | Numbers, official names, game text. Its own writing stays out |
| Serebii Poké Pelago ([SM](https://www.serebii.net/sunmoon/pokepelago.shtml), [USUM](https://www.serebii.net/ultrasunultramoon/pokepelago.shtml)) and [Pokémon Refresh](https://www.serebii.net/sunmoon/pokemonrefresh.shtml) | No licence; approved by [016](../tickets/016-approved-no-licence-sources.md) | the pages | Numbers only, after Bulbapedia |
| PokeAPI, as pkdex ships it | BSD-3-Clause | built `location-areas/poke-pelago-*` files | Already in |
| PKHeX at `cd20cbe` | GPL-3.0-or-later | file list; `Encounters7SM.cs` and `Encounters7USUM.cs` searched | No Pelago table found. `ResortSave7.cs` is a save layout, not on ADR 0005's list |

pret has no Generation 7 project.

## Poké Pelago

| Data | Shape | Rows | Compressed | Source |
| --- | --- | --- | --- | --- |
| Isle Abeens wild visitors | `{game, species, progress, minLevel, maxLevel, rate}`; level is one range per progress stage | 26 species per game pair (SM, USUM), 5 rate columns | 0.5 kB | Bulbapedia; its level table is under Sun and Moon only, and Serebii's USUM page gives the same levels |
| Isle Aphun findable items | `{path, item, rarity, games}`; 4 path names and descriptions are game text | 42, plus a rule for the fourth path | 0.3 kB | Bulbapedia |
| Island phases: Pokémon and beans needed, plots, items per expedition, groups, exp and EVs per session, bath capacity and timer; level ranges; session, expedition and overheat times; friendship per tick; group and ground limits; 10 Rainbow Beans for finishing | constants by island and phase | 15 phase rows | 0.3 kB | Bulbapedia |
| Isle Avue relaxation messages | `{text, min?, max?}`, or `{text, state: "overheated"}` | 4 friendship ranges and 1 overheated line | 0.3 kB | Bulbapedia (game text) |
| Mohn's lines | game text | 95 strings | 5.9 kB | Bulbapedia |

- **The visitors are a real gap in what ships.** PokeAPI has one `gift` row per game (Skarmory in Sun and Moon, Lapras in the Ultra games, 37-43, rate 8); the other two Pelago areas are empty. Those two match Bulbapedia after rounding (Skarmory 7.89, Lapras 8.11 at Poni Island), so the build only needs exact rates and the other species and stages.
- Serebii agrees with Bulbapedia on the visitor rates in all 26 species of each pair, allowing for Bulbapedia's split of the Champion stage by version.
- There is an unreachable first stage, before Akala Island. Bulbapedia's Trivia section gives it: the games hold the data, but the Pelago cannot be visited until after that stage. SM has 7 species at 18.75% or 6.25% (Lv. 1-7); USUM has 5 at 20%. Bulbapedia gives no USUM level; Serebii's USUM page gives Lv. 1-7. About 0.1 kB more (not in the row above). The shape ticket decides whether unreachable rows ship.
- Version exclusives are inside the tables (Rufflet and Vullaby; in USUM also Houndour and Electrike in the Champion columns).
- Isle Avue message ranges also differ: Bulbapedia 100-199, 200-254, 255; Serebii 100-149, 150-199, 200-250. Bulbapedia wins.
- Other conflicts, Bulbapedia first: Isle Aplenny phase 3 needs 45 Pokémon and 135 beans (Serebii 30 and 90); Isle Aphun phase 3 needs 180 beans (Serebii 150).
- Aphun items have rarity words only (Very common to Very Rare). No numeric chance was found, and Bulbapedia marks this as open.
- Isle Aplenny berry hours and yields by phase are already decided in [022](../tickets/022-later-contest-berry-shape.md).
- Evelup drink names beyond "Level Boost Drink" and their descriptions are only on Serebii, which may not supply text: gap.

## Pokémon Refresh

| Data | Shape | Rows | Compressed | Source |
| --- | --- | --- | --- | --- |
| Points per action | `{event, affection, fullness, enjoyment, when?}` | 23 | 0.4 kB | Bulbapedia |
| Affection level thresholds | `{level, points}` | 6 | under 0.1 kB | Bulbapedia; already listed in [023](./023-formula-constants.md) |
| Petting effects (gooey, haunted, slimy, burning, cutting, freezing, paralyzing) | `{species, forme?, effect}` | 140 | 0.7 kB | Bulbapedia `Petting` (910 rows) |
| Species that can high five | species and forme ids | 97 | 0.2 kB | Bulbapedia `Petting` |
| Affection battle messages | `{minLevel, event, text, games}` | 56 strings | 1.0 kB | Bulbapedia `Affection` (game text) |

- Serebii gives 250 for the fifth level; Bulbapedia gives 255. Bulbapedia wins.
- Affection's battle effects are battle values, already covered by [013](../tickets/013-battle-values-rules.md).
- The Petting and Affection pages also cover Pokémon-Amie (X, Y, ORAS), so the effects, high fives and messages serve both features. Which games each effect or high five applies to was not checked per row.

## Cannot be had

| Data | Why | What was checked |
| --- | --- | --- |
| Favored and disfavored petting spot per species | The only list found is in Bulbapedia's own words ("Tip of the bulb"), which stay out | Bulbapedia `Petting`; Serebii's Refresh page has no list |
| Which moves and weather make a Pokémon need each care tool | Only examples are given, not a full list | Bulbapedia Refresh page and a search for "comb" and "towel"; Serebii's Refresh page names two more moves |
| Which species can be combed, and which Water types skip the dryer | No list | the same |
| Evelup drink names beyond "Level Boost Drink", and drink descriptions | Only Serebii has them, and it may not supply text | Bulbapedia Pelago and Mohn/Quotes pages |
| Numeric chances for Aphun items; the chance of a Pokémon needing grooming | Not published on these pages | Bulbapedia and Serebii pages above |

## Size and method

About 4 kB compressed without Mohn's lines, about 10 kB with them. Tables were parsed from the page wikitext, or typed row by row (island constants, action rows), into minimal JSON, then gzip -9. Built records will differ.

## Not covered

Pokémon-Amie's own data (its points per action, decorations and mini-games) was not looked up.
