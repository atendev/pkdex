# Pokémon-Amie data beyond Poké Puffs

Findings for [ticket 033](../tickets/033-amie-data.md), checked 2026-12-27. Pokémon-Amie is in X, Y, Omega Ruby and Alpha Sapphire.

Already settled and not repeated here: Poké Puffs and the species that cannot eat them ([026](./026-cooking-data.md)), petting effects, high-five species and affection messages ([031](./031-pelago-refresh-data.md)), affection level points ([023](./023-formula-constants.md)) and affection's battle effects ([013](../tickets/013-battle-values-rules.md)).

## Sources and licences

| Source | Licence | Read | What may be taken |
| --- | --- | --- | --- |
| Bulbapedia [Pokémon-Amie](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon-Amie) (4678237), [List of Décor items](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon-Amie_D%C3%A9cor_items) (4691946), [Berry Picker](https://bulbapedia.bulbagarden.net/wiki/Berry_Picker) (4589095), [Head It](https://bulbapedia.bulbagarden.net/wiki/Head_It) (4589094), [Tile Puzzle](https://bulbapedia.bulbagarden.net/wiki/Tile_Puzzle) (4589093), [Poké Puff](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Puff) (4522035), [Petting](https://bulbapedia.bulbagarden.net/wiki/Petting) (4672683) | CC BY-NC-SA 2.5 | the pages | Numbers, official names, game text. Its own writing stays out |
| Serebii [Pokémon-Amie](https://www.serebii.net/xy/pokemonamie.shtml) and [Decorations](https://www.serebii.net/xy/pokemonamiedecorations.shtml) | No licence; approved by [016](../tickets/016-approved-no-licence-sources.md) | the pages | Numbers only, after Bulbapedia |
| PKHeX at `cd20cbe` | GPL-3.0-or-later | file list, `text_Puff_en.txt` | Puff names only, which 026 covers. The file list shows no Amie Décor names |

pret has no Generation 6 project.

## What there is

| Data | Shape | Rows | Compressed | Source |
| --- | --- | --- | --- | --- |
| Décor items | `{name, kind, category, starter?}`; kind is wallpaper, one of two cushion sets or one of two object sets; category is a type, color, cloud, pattern or classy | 206 (34, 52, 52, 34, 34), 11 given at the start | 1.7 kB | Bulbapedia Décor list |
| How Décor items are earned | `{set, categories, unlock?, fiveStars?, affection[]}` | 6 sets, A to F | 0.2 kB | Bulbapedia Décor list |
| Points per action | `{event, affection, fullness, enjoyment, when?, games?}` | 26 | 0.6 kB | Bulbapedia Pokémon-Amie |
| Minigame ratings and rewards | `{game, difficulty, thresholds[7], rewards[7]}`, a reward being a list of puff ids | 12 (3 games, 4 difficulties) | 0.7 kB | Bulbapedia minigame pages |
| Rating titles (game text) | `{game, difficulty, title, fiveStarTitle}` | 12 | 0.3 kB | the same |
| Visitor gifts by placed puff | `{puff, groups, minSet, minPuff}`, plus the talk icons for each set | 7 and 7 | 0.3 kB | Bulbapedia Pokémon-Amie |
| Where each Supreme puff comes from | `{puff, source}` | 6 | 0.1 kB | Bulbapedia Poké Puff; the shape ticket may put this on the 026 puff rows |
| Constants: minigame timers, scoring, Berry Picker berries, puzzle sizes, Décor limit, visitor limits, fullness bite points, stat cues (icon below 50 fullness or enjoyment, music note from 200 in both, dance every 50 affection and at 255), and the rule that visitors from one evolutionary line leave a random gift | one object | 1 | 0.6 kB | Bulbapedia |

About 4 kB compressed in all. Numbers come from minimal JSON and gzip -9; built records will differ. The Décor, minigame, title and action sizes were measured from the parsed pages. The other four were measured from rows typed by hand, which were not kept, so treat them as approximate.

- A visitor gift from a shared type is one wallpaper, four cushions and two objects of that type. That follows from the Décor categories, so it needs no rows.
- Serebii agrees on every minigame rating threshold. Its Tile Puzzle Unlimited thresholds are in points and Bulbapedia's are in puzzles solved. Working out the points from Bulbapedia's scoring rules gives the same boundaries.
- Serebii gives 250 for affection level 5; Bulbapedia gives 255. Bulbapedia wins, as in 031.
- Bulbapedia's Tile Puzzle Unlimited 4-star reward lists Deluxe Mint Poké Puff twice. It may be a typo. Serebii lists no rewards to check it against.
- For 031's high-five list: 4 of the 97 species (Zigzagoon, Ralts, Latias, Latios) are marked as starting in Omega Ruby and Alpha Sapphire, so X and Y have 93. The Petting page marks no petting effect by game.
- Contest points are ORAS only and the Hotel Richissime stay is XY only.

## Cannot be had

| Data | Why | What was checked |
| --- | --- | --- |
| Favored and disfavored petting spot per species | Only in Bulbapedia's own words, which stay out (031) | Bulbapedia Petting; Serebii gives two examples |
| The full set of faces Making Faces asks for | Only "smiling and winking" as examples | Bulbapedia Pokémon-Amie and a search for "Making Faces"; Serebii Pokémon-Amie |
| Which species eat a puff in two, three or five bites, and which fill both screens | No list, only examples or "depending on species" | Bulbapedia Pokémon-Amie and Poké Puff; Serebii Pokémon-Amie |
| Exact affection needed for each visitor gift set, and the chance of each item | The Décor list says the bounds are hard to describe | Bulbapedia Décor list and Pokémon-Amie; Serebii both pages |
| Visitor stay chance | Bulbapedia calls its numbers approximations from observation, and estimates stay out ([027](../tickets/027-cooking-data-shape.md) left them out too) | the same |

## Not checked

- The Décor names were compared with Serebii's list only loosely; 15 of 206 did not match letter for letter. Names come from Bulbapedia alone.
- Reward lists and points per action have one source.
