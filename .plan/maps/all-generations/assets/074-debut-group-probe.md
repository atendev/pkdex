# Debut-group probe

Run for [Derive forme absence from PokeAPI's form introduction group](../tickets/074-forme-introduction-group-absence.md) on 2026-12-08.

## Method

- PokeAPI `data/v2/csv/pokemon_forms.csv`, `version_groups.csv` and `pokemon.csv` from `PokeAPI/pokeapi` master (`5787c890a4d0` at the time of the run).
- Each `pokemon_forms` row's identifier was mapped to an `@pkmn` id by dropping hyphens and passed to the build's own `createVerdict` from `scripts/presence/sources.ts`, with no exception entries. This first run's matching misses suffixed default rows, so the section "Re-run through the build's form resolution" below repeats it with the build's own matching. Both runs find the same cells.
- A hit is a cell whose verdict is `present` or `unobtainable`, in a group of the same generation that was released before the form's debut group. Release order used: red-green-japan, blue-japan, red-blue, yellow, gold-silver, crystal, ruby-sapphire, colosseum, firered-leafgreen, emerald, xd, diamond-pearl, platinum, heartgold-soulsilver, black-white, black-2-white-2, x-y, omega-ruby-alpha-sapphire, sun-moon, ultra-sun-ultra-moon, lets-go-pikachu-lets-go-eevee, sword-shield, the-isle-of-armor, the-crown-tundra, brilliant-diamond-shining-pearl, legends-arceus, scarlet-violet, the-teal-mask, the-indigo-disk, legends-za, mega-dimension, champions.
- Colosseum, XD (formes `not-in-sources`), Legends: Z-A and Mega Dimension (own `gen9legends` source) were skipped.

## Release months

First release in any region, for the release-order constant's comments. PokeAPI has no release dates. Source: Bulbapedia, [List of games by release date](https://bulbapedia.bulbagarden.net/wiki/List_of_games_by_release_date) (Japanese column, read 2026-12-08), which gives, for example, Red and Green 27 February 1996, FireRed and LeafGreen 29 January 2004, Emerald 16 September 2004, Diamond and Pearl 28 September 2006 and Platinum 13 September 2008. The international `red-blue` month is its North American date on the same page. Champions launched on Switch on 8 April 2026 ([Gematsu](https://www.gematsu.com/2026/02/pokemon-champions-launches-in-april-for-switch-later-in-2026-for-ios-and-android), [RPG Site](https://www.rpgsite.net/news/19954-pokemon-champions-releases-on-april-8-for-nintendo-switch-and-switch-2)).

red-green-japan 1996-02, blue-japan 1996-10, yellow 1998-09 (Japan, 12 September), red-blue 1998-09 (North America, 28 September), gold-silver 1999-11, crystal 2000-12, ruby-sapphire 2002-11, colosseum 2003-11, firered-leafgreen 2004-01, emerald 2004-09, xd 2005-08, diamond-pearl 2006-09, platinum 2008-09, heartgold-soulsilver 2009-09, black-white 2010-09, black-2-white-2 2012-06, x-y 2013-10, omega-ruby-alpha-sapphire 2014-11, sun-moon 2016-11, ultra-sun-ultra-moon 2017-11, lets-go-pikachu-lets-go-eevee 2018-11, sword-shield 2019-11, the-isle-of-armor 2020-06, the-crown-tundra 2020-10, brilliant-diamond-shining-pearl 2021-11, legends-arceus 2022-01, scarlet-violet 2022-11, the-teal-mask 2023-09, the-indigo-disk 2023-12, legends-za 2025-10, mega-dimension 2025-12, champions 2026-04.

- The `red-blue` group is the international release, since Japanese Red, Green and Blue have their own groups. Japanese Yellow came out two weeks before it, so the constant puts `yellow` before `red-blue`. The probe ran with `red-blue` first. The swap changes no result, because no form row debuts in `red-blue` (id 1) or `yellow` (id 2). All 151 Generation 1 forms debut in `red-green-japan` (id 28), which has its own `gen1jpn` source.
- In this CSV, introduction ids in use and their row counts: 3:125, 5:140, 6:1, 7:2, 8:131, 9:7, 10:1, 11:171, 14:6, 15:154, 16:27, 17:156, 18:55, 19:4, 20:221, 24:28, 25:127, 26:13, 27:10, 28:151, 31:49. No row debuts in `champions` (32) or `legends-za` (30).

## Results

PokeAPI's group ids and its `order` column both put emerald (id 6, order 8) before firered-leafgreen (id 7, order 11). The `order` column also puts colosseum and xd after emerald.

The table lists raw hits, before the rule's group and DLC limits. The last column gives what the decided rule does with each.

| Cell group | Own forme source | Formes | Debut group | Verdict | Under the rule |
|---|---|---|---|---|---|
| diamond-pearl | no | giratina-origin, shaymin-sky, rotom-fan, rotom-frost, rotom-heat, rotom-mow, rotom-wash | platinum | present | absent |
| diamond-pearl | no | pichu-spiky-eared | heartgold-soulsilver | present | absent |
| ruby-sapphire | yes | deoxys-attack, deoxys-defense | firered-leafgreen | unobtainable | kept, sub-mod group (078) |
| ruby-sapphire | yes | deoxys-speed | emerald | unobtainable | kept, sub-mod group (078) |
| firered-leafgreen | yes | deoxys-speed | emerald | unobtainable | kept, sub-mod group (078) |
| black-white | yes | keldeo-resolute | black-2-white-2 | unobtainable | kept, sub-mod group (078) |
| sun-moon | yes | togedemaru-totem | ultra-sun-ultra-moon | present | kept, sub-mod group (078) |
| scarlet-violet | no | 23 formes, including ogerpon and its masks, terapagos formes, okidogi, munkidori, fezandipiti, pecharunt, archaludon, hydrapple, poltchageist and sinistcha formes, ursaluna-bloodmoon | the-teal-mask or the-indigo-disk | present | kept, DLC debut counts as scarlet-violet |
| the-teal-mask | DLC copy | 10 formes | the-indigo-disk | present | kept, DLC group copies scarlet-violet |

- In groups that take generation presence, only diamond-pearl has hits once DLC debuts count as the base game. Its eight hits are the eight Diamond-Pearl `absent` entries in `exceptions/presence-unknown.json`.
- Emerald has no hits by release order. Deoxys Attack and Defense debut in FireRed-LeafGreen, which came first, and Deoxys Speed debuts in Emerald itself. The pret-cited Emerald entries stay.
- `pichu-spiky-eared` has no `pokemon.csv` row. It is a non-default form of `pichu`, so the match has to use the form identifier.
- Sword-Shield, Ultra Sun-Ultra Moon, Omega Ruby-Alpha Sapphire, Black 2-White 2, HeartGold-SoulSilver, Crystal and Yellow have no hits. `@pkmn`'s generation data already leaves out Hisuian and Let's Go formes.

## Re-run through the build's form resolution

Run during council round 1 on 2026-12-08, because the first run matched rows by name only.

- The build's `species-formes` step (`scripts/pipeline/steps.ts`) ran on a cached PokeAPI copy from 2026-12-05 in offline mode. Its `formResolutions` map gives every `pokemon-form` row's resolution through `resolveFormRow`: exact name, crosswalk entry, then a default row follows its `pokemon` row.
- A forme's debut group is the earliest, in the release order above (`yellow` before `red-blue`), of the CSV debut groups of the rows that resolve to the forme, to one of its appearances, or to a split that names it. A DLC debut counts as its base game.
- Each group except Colosseum, XD, Legends: Z-A, Mega Dimension and the DLC groups was checked with `createVerdict`, for formes whose debut is in the group's generation and later in release order.

Results:

- All 1,579 CSV rows have a build resolution. 1,374 of 1,378 formes get a debut. The four without one are `ogerpon-cornerstone-tera`, `ogerpon-hearthflame-tera`, `ogerpon-teal-tera` and `ogerpon-wellspring-tera`, which no form row resolves to. They derive nothing.
- Hits are the same as the first run: diamond-pearl (no own source) has the eight formes above, and ruby-sapphire (3), firered-leafgreen (1), black-white (1) and sun-moon (1) have the six sub-mod cells. No other group has a hit, including red-blue, yellow, blue-japan, emerald, sword-shield, brilliant-diamond-shining-pearl, legends-arceus, scarlet-violet and champions.
- Suffixed default rows such as `arceus-normal`, `enamorus-incarnate` and `poltchageist-counterfeit` resolve to their formes through their `pokemon` row. Enamorus and Poltchageist add no hit, because their debut is legends-arceus and the-teal-mask (counted as scarlet-violet) and no earlier group of their generation lists them as present.
