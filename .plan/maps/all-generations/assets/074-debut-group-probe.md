# Debut-group probe

Run for [Derive forme absence from PokeAPI's form introduction group](../tickets/074-forme-introduction-group-absence.md) on 2026-12-08.

## Method

- PokeAPI `data/v2/csv/pokemon_forms.csv`, `version_groups.csv` and `pokemon.csv` from `PokeAPI/pokeapi` master (`5787c890a4d0` at the time of the run).
- Each `pokemon_forms` row's identifier was mapped to an `@pkmn` id by dropping hyphens and passed to the build's own `createVerdict` from `scripts/presence/sources.ts`, with no exception entries.
- A hit is a cell whose verdict is `present` or `unobtainable`, in a group of the same generation that was released before the form's debut group. Release order used: red-green-japan, blue-japan, red-blue, yellow, gold-silver, crystal, ruby-sapphire, colosseum, firered-leafgreen, emerald, xd, diamond-pearl, platinum, heartgold-soulsilver, black-white, black-2-white-2, x-y, omega-ruby-alpha-sapphire, sun-moon, ultra-sun-ultra-moon, lets-go-pikachu-lets-go-eevee, sword-shield, the-isle-of-armor, the-crown-tundra, brilliant-diamond-shining-pearl, legends-arceus, scarlet-violet, the-teal-mask, the-indigo-disk, legends-za, mega-dimension, champions.
- Colosseum, XD (formes `not-in-sources`), Legends: Z-A and Mega Dimension (own `gen9legends` source) were skipped.

## Results

PokeAPI's group ids and its `order` column both put emerald (id 6, order 8) before firered-leafgreen (id 7, order 11). The `order` column also puts colosseum and xd after emerald.

| Cell group | Own forme source | Formes | Debut group | Verdict |
|---|---|---|---|---|
| diamond-pearl | no | giratina-origin, shaymin-sky, rotom-fan, rotom-frost, rotom-heat, rotom-mow, rotom-wash | platinum | present |
| diamond-pearl | no | pichu-spiky-eared | heartgold-soulsilver | present |
| ruby-sapphire | yes | deoxys-attack, deoxys-defense | firered-leafgreen | unobtainable |
| ruby-sapphire | yes | deoxys-speed | emerald | unobtainable |
| firered-leafgreen | yes | deoxys-speed | emerald | unobtainable |
| black-white | yes | keldeo-resolute | black-2-white-2 | unobtainable |
| sun-moon | yes | togedemaru-totem | ultra-sun-ultra-moon | present |
| scarlet-violet | no | 23 formes, including ogerpon and its masks, terapagos formes, okidogi, munkidori, fezandipiti, pecharunt, archaludon, hydrapple, poltchageist and sinistcha formes, ursaluna-bloodmoon | the-teal-mask or the-indigo-disk | present |
| the-teal-mask | DLC copy | 10 formes | the-indigo-disk | present |

- In groups that take generation presence, only diamond-pearl has hits once DLC debuts count as the base game. Its eight hits are the eight Diamond-Pearl `absent` entries in `exceptions/presence-unknown.json`.
- Emerald has no hits by release order. Deoxys Attack and Defense debut in FireRed-LeafGreen, which came first, and Deoxys Speed debuts in Emerald itself. The pret-cited Emerald entries stay.
- `pichu-spiky-eared` has no `pokemon.csv` row. It is a non-default form of `pichu`, so the match has to use the form identifier.
- Sword-Shield, Ultra Sun-Ultra Moon, Omega Ruby-Alpha Sapphire, Black 2-White 2, HeartGold-SoulSilver, Crystal and Yellow have no hits. `@pkmn`'s generation data already leaves out Hisuian and Let's Go formes.
