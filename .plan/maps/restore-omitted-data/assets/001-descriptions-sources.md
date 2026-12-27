# Where the descriptions come from

Measured 2026-12-27 for [ticket 001](../tickets/001-descriptions-sources.md).

## Short answer

- **PokeAPI** is the main source: moves 897 of 953, abilities 315 of 318, items 1,786 of 2,262.
- **Bulbapedia** (game text only) fills 51 more moves, 3 abilities and 36 items, plus Colosseum, XD, Gen 2 items and most of Champions.
- Gen 1 has no descriptions to get: no RBY entry turned up in any swept Bulbapedia page.
- One text per entity is about 80 kB of gzip. One per version group is about 280 kB of gzip as a single file per kind, and adds about 430 kB to the npm tarball.

## Sources, licences and pins

| Source | What it gives | Licence | Pin | Use |
| --- | --- | --- | --- | --- |
| [PokeAPI](https://github.com/PokeAPI/pokeapi) `moveflavortext`, `abilityflavortext`, `itemflavortext`, English, from `https://graphql.pokeapi.co/v1beta2` | Text per version group | BSD-3-Clause for the project ([LICENSE.md](https://github.com/PokeAPI/pokeapi/blob/8ad646541e6b13fd4a51734ea7444bfd4da224be/LICENSE.md)). The text itself is the games' | Commit `8ad646541e6b13fd4a51734ea7444bfd4da224be` (2026-12-13), reported by `/api/v2/meta`, same as `manifests/source-manifest.json` | Yes, as for species `flavorText` (ADR 0007) |
| [Bulbapedia](https://bulbapedia.bulbagarden.net), MediaWiki API | `movedescentry` rows (moves, items), `AbilityInfobox/desc` (abilities, per generation) | CC BY-NC-SA 2.5 for its writing, which stays out. Game text allowed (map Notes) | Revision id per page | Yes, game text only |
| `@pkmn/dex` 0.11.2 `desc` / `shortDesc` | Showdown's own effect summaries, not in-game text | MIT | npm version in the lockfile and source manifest | Already ships as `effect` / `shortEffect` |
| pret (pokegold, pokecrystal, pokeemerald, pokefirered) | Gen 2 and 3 description files exist at the pinned commits | **No licence file** | Commits in `scripts/history/pretSource.ts` | No, under the map's "no licence stays out". Bulbapedia covers this |
| projectpokemon/za-textport at `0eb14d7` | Names only in the files sampled (`English/moves.txt`, `abilities.txt`, `items.txt`) | MIT | `scripts/history/zaTextportSource.ts` | Nothing to take. Other files not opened (unverified) |
| PekanMmd/Pokemon-XD-Code at `ecb439a` | The `JSON/` files sampled hold names and short developer notes | GPL-2.0 | `scripts/history/xdCodeSource.ts` | Nothing to take. Binary and game assets not searched (unverified) |
| kwsch/PKHeX at `cd20cbe` | Name lists. No description files seen by file name | GPL-3.0-or-later | `scripts/history/pkhexSource.ts` | Nothing to take (file names only checked) |

Sample Bulbapedia revisions read: Pound 4687032, Protect 4679498, Potion 4694654, Master Ball 4673472, Leftovers 4647047, Intimidate 4682769, Stench 4650817, Shadow Rush 4629696, G-Max Wildfire 4693618, Blazing Torque 4653012, Mega Sol 4692254.

PokeAPI download fingerprints (sha256 of my JSON dump, rows): moves `7b51e23a…` 10,486; abilities `2ff2323d…` 2,881; items `ccd9010c…` 16,655.

### Master Ball redaction

`exceptions/text-redactions.json` removes `item:master-ball:effect` and `item:master-ball:shortEffect`, because the `@pkmn` 0.11.2 strings (MIT package) are word-for-word game text. PokeAPI has the Master Ball description for all 18 of its item version groups, so a description field can carry it.

- `tests/gate/pipeline.test.ts` fails if any built file holds "best ball with the ultimate performance" or "will catch any wild pokemon". Shipping the description breaks that test, so ticket 008 has to change it along with the redaction list.

### `@pkmn` short descriptions

- Coverage of shipped `shortEffect`: moves 952 of 953, abilities 318 of 318, items 1,162 of 2,262 (the item figure mixes `@pkmn` and PokeAPI effect entries).
- Exact copies of PokeAPI game text (case, accents and spacing ignored): 2 move `shortDesc`, 0 ability, 11 item `shortDesc` and 11 item `desc` (mostly Apricorn-type balls). These already ship.

## Coverage

Entity lists and per-version-group presence come from `release-out/pkdex-0.2.0-test.1.tgz` (built 2026-12-27, before commit 5b6ef49). "Present" is pkdex's presence list, without the `unobtainable` and `unknown` ones.

How to read the tables:

- DLC groups count the base game's text too, since PokeAPI files almost all of it there. Mega Dimension counts Legends: Z-A's.
- "+BP" is what Bulbapedia adds where PokeAPI has nothing. It comes from parsing wiki markup, not from checking each page by hand.
- "Empty" is what neither gave. Treat it as an upper bound: the parser or the page title may miss some.
- Cells are PokeAPI / +BP / empty.

| Version group | Moves: present | Moves | Abilities: present | Abilities | Items: present | Items |
| --- | --- | --- | --- | --- | --- | --- |
| red-green-japan, blue-japan, red-blue, yellow | 165 | 0 / 0 / 165 | none | none | 127 | 0 / 0 / 127 |
| gold-silver | 251 | 251 / 0 / 0 | none | none | 208 | 0 / 142 / 66 |
| crystal | 251 | 251 / 0 / 0 | none | none | 208 | 0 / 144 / 64 |
| ruby-sapphire | 354 | 354 / 0 / 0 | 76 | 76 / 0 / 0 | 316 | 279 / 0 / 37 |
| emerald | 354 | 354 / 0 / 0 | 76 | 76 / 0 / 0 | 316 | 306 / 1 / 9 |
| colosseum (moves partial) | 1 | 0 / 1 / 0 | 76 | 0 / 76 / 0 | none | none |
| xd (moves partial) | 18 | 0 / 18 / 0 | 76 | 0 / 76 / 0 | none | none |
| firered-leafgreen | 354 | 354 / 0 / 0 | 76 | 76 / 0 / 0 | 316 | 304 / 1 / 11 |
| diamond-pearl | 467 | 467 / 0 / 0 | 123 | 123 / 0 / 0 | 513 | 441 / 1 / 71 |
| platinum | 467 | 467 / 0 / 0 | 123 | 123 / 0 / 0 | 513 | 445 / 1 / 67 |
| heartgold-soulsilver | 467 | 467 / 0 / 0 | 123 | 123 / 0 / 0 | 513 | 511 / 0 / 2 |
| black-white | 559 | 559 / 0 / 0 | 164 | 164 / 0 / 0 | 622 | 604 / 2 / 16 |
| black-2-white-2 | 559 | 559 / 0 / 0 | 164 | 164 / 0 / 0 | 622 | 614 / 6 / 2 |
| x-y | 617 | 617 / 0 / 0 | 191 | 188 / 3 / 0 | 744 | 683 / 20 / 41 |
| omega-ruby-alpha-sapphire | 621 | 621 / 0 / 0 | 191 | 191 / 0 / 0 | 763 | 755 / 4 / 4 |
| sun-moon | 707 | 701 / 0 / 6 | 233 | 232 / 1 / 0 | 1035 | 808 / 54 / 173 |
| ultra-sun-ultra-moon | 710 | 710 / 0 / 0 | 233 | 233 / 0 / 0 | 1041 | 895 / 6 / 140 |
| lets-go-pikachu-lets-go-eevee | 227 | 227 / 0 / 0 | none | none | not in sources | see below |
| sword-shield and both DLC | 698 | 665 / 33 / 0 | 267 | 267 / 0 / 0 | 1430 | 1096 / 10 / 324 |
| brilliant-diamond-shining-pearl | 545 | 511 / 0 / 34 | 159 (partial) | 159 / 0 / 0 | 27 (partial) | 26 / 0 / 1 |
| legends-arceus | 177 | 168 / 9 / 0 | none | none | 149 (partial) | 123 / 24 / 2 |
| scarlet-violet and both DLC | 697 | 680 / 12 / 5 | 310 | 307 / 3 / 0 | 1855 | 1303 / 7 / 545 |
| legends-za, mega-dimension | 340 | 340 / 0 / 0 | none | none | not in sources | see below |
| champions | 525 | 0 / 482 / 43 | 228 (partial) | 8 / 220 / 0 | 1782 (suspect) | 0 / 172 / 1610 |

pkdex has no item presence for Let's Go or Legends: Z-A, but PokeAPI has item text for both (1,024 and 1,621 items once placeholders are dropped). It also has text for items or moves that pkdex does not mark present elsewhere, for example 1,139 items in Legends: Arceus.

The Champions item presence list (1,782) looks wrong for a game with a small item set, so its "empty" figure says little. Unverified.

### Entities with no text in any version group

| Kind | Entities | PokeAPI | Added by Bulbapedia | Nothing |
| --- | --- | --- | --- | --- |
| Moves | 953 | 897 | 51 (33 G-Max, 18 Shadow) | 5 |
| Abilities | 318 | 315 | 3 (Embody Aspect Teal, Cornerstone, Wellspring) | 0 |
| Items | 2,262 | 1,786 | 36 | 440 |

- **Moves with nothing:** the five Torques (`blazing`, `combat`, `magical`, `noxious`, `wicked`). Bulbapedia shows `---` and a hidden note that the game gave them none.
- **Embody Aspect:** counted as filled from the shared ability page's infobox. Whether that text is right for each mask was not checked.
- **Items with nothing:** 300 Dynamax Crystals, 129 machines, 11 others: `apricorn`, `battle-pocket`, `candy-jar`, `catching-pocket`, `kings-leaf`, `mail`, `medicine-pocket`, `power-up-pocket`, `prz-cure-berry`, `psn-cure-berry`, `strange-ball`. The Strange Ball's in-game text is just dashes.
- **Dynamax Crystals** have one shared text with a Pokémon name slot (Bulbapedia "Dynamax Crystal"). PokeAPI's copy is broken (`[VAR …]` or the name dropped). A fixed template could be shipped or left out; ticket 008 decides. They are not in the Bulbapedia figures.
- **Machines** were not looked up on Bulbapedia. In game a TM usually shows its move's description, so it may be derivable from the move (unverified). Most "empty" items in Gen 2 (58) and Scarlet and Violet (234) are machines.
- Other large empty groups: 80 species candies and 42 unused items in Sun and Moon, data cards and apricorns in Gen 4, key items in Gens 3 to 6. Some are likely presence-list entries for items the game cannot show (unverified).
- 33 moves and 40 items have no `sourceIds.pokeapi`. 18 PokeAPI move names (`--physical` / `--special` Z-moves) match no pkdex `sourceIds.pokeapi` and were not mapped, so a build needs a crosswalk for them.

### Text the build must drop or clean

- "Dummy Data" and "This move can’t be used…" rows: 128 move rows, all in sword-shield after matching to pkdex ids.
- Items: 1,500 rows with a broken `[VAR]` or missing name, and 526 placeholders (`N/A`, dashes).
- Line breaks and soft hyphens need the same unwrapping as species entries (`scripts/build/species.ts`).
- PokeAPI has ability rows for Let's Go (233), which has no abilities. Filter by presence.

## Size

PokeAPI text only, matched to pkdex ids, junk removed. Compact JSON, one file per kind, gzip level 9.

"One per entity" is the latest text. "Per version group" is a list of `{versionGroup, text}`. "Merged" stores each distinct text once with the version groups that share it.

| Kind | Shape | Entries | Raw JSON | gzip | xz |
| --- | --- | --- | --- | --- | --- |
| Moves | one | 897 | 111 kB | 28.7 kB | 25.6 kB |
| Moves | per version group | 10,286 | 1,393 kB | 115 kB | 88 kB |
| Moves | merged | 3,548 | 617 kB | 75 kB | 60 kB |
| Abilities | one | 315 | 31 kB | 8.8 kB | 8.4 kB |
| Abilities | per version group | 2,881 | 304 kB | 27.6 kB | 23.2 kB |
| Abilities | merged | 854 | 140 kB | 16.7 kB | 15.4 kB |
| Items | one | 1,786 | 214 kB | 44.6 kB | 38.5 kB |
| Items | per version group | 14,629 | 2,117 kB | 136 kB | 108 kB |
| Items | merged | 4,316 | 841 kB | 84 kB | 69 kB |
| **All** | one | 2,998 | 356 kB | 82 kB | 73 kB |
| **All** | per version group | 27,796 | 3,814 kB | 279 kB | 220 kB |
| **All** | merged | 8,718 | 1,598 kB | 175 kB | 144 kB |

Effect on the npm package, measured by adding the text to each record and repacking:

| Variant | Tarball (bytes) | Unpacked (bytes) |
| --- | --- | --- |
| Repacked, unchanged | 7,171,289 | 75,652,655 |
| One per entity | 7,328,346 (+157 kB) | 76,012,326 (+360 kB) |
| Per version group | 7,598,002 (+427 kB) | 79,470,907 (+3.8 MB) |

With the Bulbapedia fills (555 move, 379 ability and 595 item entries), per version group becomes 1,461 kB / 347 kB / 2,180 kB raw and 129 / 34 / 144 kB gzip for moves, abilities and items. "Latest" then often means the shorter Champions text, so ticket 008 should say which game wins.

## Left open

- Empty cells were not checked page by page, apart from samples.
- The 43 Champions moves with no text (`pound`, `aqua-jet`, `dragon-claw` and others) may be a gap on Bulbapedia or moves not really in Champions.
- The 34 empty BDSP moves are almost all G-Max moves, which that game does not have. This points to the presence list, not to a text gap.
- Bulbapedia ability text is per generation, so one generation's text was spread over its version groups.
