# 002: PokeAPI coverage and limits for a Gen 9 snapshot

Researched 2026-12-01. Live data was at PokeAPI commit `de6760b` (deployed 2026-11-23 13:40 UTC, from `/api/v2/meta`). All counts below come from that deployment.

## Summary

- **GraphQL caps every root select at 100,000 rows with no error or warning.** `_aggregate` counts are not capped. Page with `order_by: {id: asc}` plus `limit`/`offset` until a page comes back short, then check the total against `_aggregate.count`.
- **GraphQL is rate limited to 100 calls per hour per IP**, restarts daily at 01:00 UTC with about 2 minutes of downtime, and is labelled beta. REST has no rate limit and is served as static files.
- **GraphQL wins for bulk tables** (learnsets, encounters, evolutions, sprites): one to 14 calls instead of hundreds or thousands. REST wins only on evolution details, where it decodes two fields for you, and as a fallback because it never caps or throttles.
- **Encounters exist for Gen 1 to Gen 8 Sword/Shield and its DLC.** BDSP, Legends: Arceus, Scarlet/Violet with both DLCs, Legends: Z-A, Mega Dimension and Champions have **zero** encounter rows. ORAS is partial.
- **Evolution rows expose every condition**, including `time_of_day`, `trade_species`, `party_species`, `party_type`, `required_pokemon_form`, `evolved_pokemon_form`, `region`, `version_group`, and newer fields like `used_move`, `min_steps`, `condition_expression` and `percentage_chance`. The comment in `pokeapi.ts:78` saying party and trade species are not in the schema is wrong.
- **Learnsets are per `pokemon` row, so regional and battle forms have their own.** 1,317 of 1,351 pokemon rows have moves; the 34 without are all Gigantamax. Cosmetic forms that exist only as `pokemonform` rows (Unown letters and similar) have no learnset of their own.
- **The sprite object is identical in REST and GraphQL.** A key is non-null only if the file is in the sprites repo manifest at build time, so `null` means "no such file". The manifest itself is a public 339 KB gzip.
- **Data changes several times a week.** `GET /api/v2/meta` returns the deployed PokeAPI git hash. That is the CI signal. GraphQL has no equivalent and can lag REST by days.

## 1. GraphQL row cap and paging

### The cap

Every table in the v1beta2 Hasura metadata has an anonymous select permission with `limit: 100000` (163 of 165 table files; the two without are `encounterpokemondetail`, which is not exposed at all, and `typesprites`). `api_limits.yaml` is `{}`, so there is no depth, node or time limit beyond that.

Source: `graphql/v1beta2/metadata/databases/default/tables/public_pokemon_v2_pokemonmove.yaml` in [PokeAPI/pokeapi](https://github.com/PokeAPI/pokeapi/tree/master/graphql/v1beta2/metadata) at `de6760b`:

```yaml
select_permissions:
  - role: anon
    permission:
      columns: '*'
      filter: {}
      limit: 100000
      allow_aggregations: true
```

Check, run with `grep -rh 'limit:' graphql/v1beta2/metadata/databases | sort | uniq -c` on a sparse clone: `163       limit: 100000`.

### Live proof that the cap is silent and that offset paging works

`encounter_aggregate.count` is 117,585 (max id 123,488).

```graphql
{ encounter(order_by:{id:asc}, offset: 17000) { id } }
```
Result: `{"returned":100000,"first":20263,"last":122903}`. Without a cap this would return 100,585 rows. No `errors` key, no warning.

```graphql
{ encounter(order_by:{id:asc}, offset: 117000, limit: 1000) { id } }
```
Result: `{"returned":585,"last":123488}`. Offset past the cap works, so plain offset paging reaches every row.

### Table sizes (aggregates are not capped)

```graphql
{ pokemonmove_aggregate { aggregate { count } } pokemon_aggregate { aggregate { count } }
  pokemonspecies_aggregate { aggregate { count } } encounter_aggregate { aggregate { count } }
  pokemonform_aggregate { aggregate { count } } evolutionchain_aggregate { aggregate { count } }
  pokemonevolution_aggregate { aggregate { count } } version_aggregate { aggregate { count } }
  versiongroup_aggregate { aggregate { count } } }
```

| Table | Rows | Over the cap? |
|---|---|---|
| pokemonmove | 665,810 | Yes, 7 pages at 100k or 14 at 50k |
| encounter | 117,585 | Yes, 2 to 3 pages |
| pokemonform | 1,579 | No |
| pokemon | 1,351 | No |
| pokemonspecies | 1,025 | No |
| pokemonevolution | 702 | No |
| evolutionchain | 540 | No |
| version | 53 | No |
| versiongroup | 32 | No |

### How to page

1. Read `<table>_aggregate { aggregate { count } }` first.
2. Loop `<table>(order_by: {id: asc}, limit: N, offset: k*N)` until a page returns fewer than N rows. Keyset (`where: {id: {_gt: lastId}}`) also works and does not drift if rows are inserted mid-run.
3. Assert the fetched total equals the aggregate count.
4. Budget calls: the server allows 100 per hour per IP (below). The full learnset at 50k per page is 14 calls; encounters are 3; everything else is 1 each. A full snapshot fits in roughly 30 calls.

The current `LEARNSET_SUPPLEMENT_QUERY` (`scripts/utils/pokeapi.ts:337`) has no `order_by`, `limit` or `offset`, which is why it stops at exactly 100,000 rows (review note 01, finding 1). `GAME_QUERY`, `SPRITE_QUERY` and `POKEDEX_QUERY` also lack `order_by`, so their row order is not stable between runs.

### Service limits

From the GraphQL docs page ([pokeapi.co/graphql](https://pokeapi.co/graphql), source `src/content/docs/graphql.mdx` in [PokeAPI/pokeapi.co](https://github.com/PokeAPI/pokeapi.co)):

> A 100 calls/h per IP rate-limit is put in place, the instance is set to reboot every day at 1AM UTC with a consequent 2 minutes of downtime, every successfull HTTP response is cached server-side, sporadic maintenance and testing might stop the service.

> This endpoint can be subject to changes in the future. Only POST requests are allowed.

> This v1beta specification has been removed as of November 2026.

Observed response headers: `cache-control: max-age=1800`, `x-proxy-cache: MISS`, `x-cache-date`. So identical queries within 30 minutes get the cached answer. No rate-limit headers are returned, so a client cannot see how many calls remain.

## 2. REST versus GraphQL

REST facts, from [pokeapi.co/v2](https://pokeapi.co/v2) (source `src/content/docs/v2/index.mdx`):

> Since the move to static hosting in November 2018, rate limiting has been removed entirely, but we still encourage you to limit the frequency of requests to limit our hosting costs.

> HTTP Requests with a malformed query string are blocked. Only `limit` and `offset` parameters are allowed.

REST responses carry `cache-control: public, max-age=86400`. A list call accepts any `limit`: `GET /api/v2/pokemon?limit=100000` returned `{"count":1351,"n":1351,"next":null}`. REST has no filtering, so each dataset is one request per resource.

The whole REST tree is also published as static JSON in [PokeAPI/api-data](https://github.com/PokeAPI/api-data) (`data/api/v2/<resource>/<id>/index.json`, repo size about 355 MB). One clone gets every resource with no rate limit.

| Dataset | GraphQL cost | REST cost | Better choice |
|---|---|---|---|
| Learnsets | 14 calls (paged) | 1,351 `/pokemon/{id}` calls | GraphQL |
| Encounters | 3 calls (paged), or nested under `location` | 1,541 `/location-area/{id}` or 1,351 `/pokemon/{id}/encounters` | GraphQL |
| Evolutions | 1 call (702 rows) | 540 `/evolution-chain/{id}` | GraphQL for cost. REST decodes `nature_bitmask` into `allowed_natures` and turns `condition_expression` into `{expression, percentage_chance, variables[]}`. Both are easy to decode from GraphQL (see section 4). |
| Sprites | 1 call | 1,351 calls | GraphQL. The JSON is byte-identical (checked for Pikachu with `jq -S` and `cmp`). |
| Species, forms, games, pokedexes, items | 1 call each | hundreds each | GraphQL |
| Anything, when GraphQL is down or throttled | n/a | api-data clone | REST via api-data |

Conclusion: no dataset is better from live REST. The api-data clone is the only REST path worth keeping, as a fallback that has no rate limit, no cap and is always current with the REST deploy.

## 3. Encounter coverage per game

Query (one call):

```graphql
{ version(order_by:{id:asc}) {
    id name versiongroup { name generation_id }
    encounters_aggregate { aggregate {
      count
      areas: count(columns: location_area_id, distinct: true)
      mons: count(columns: pokemon_id, distinct: true) } } } }
```

| Version | Version group | Gen | Encounter rows | Location areas | Distinct pokemon |
|---|---|---|---|---|---|
| red | red-blue | 1 | 891 | 74 | 106 |
| blue | red-blue | 1 | 891 | 74 | 106 |
| yellow | yellow | 1 | 877 | 74 | 106 |
| red-japan | red-green-japan | 1 | 882 | 72 | 102 |
| green-japan | red-green-japan | 1 | 882 | 72 | 102 |
| blue-japan | blue-japan | 1 | 6 | 1 | 6 |
| gold | gold-silver | 2 | 2,820 | 124 | 151 |
| silver | gold-silver | 2 | 2,820 | 124 | 151 |
| crystal | crystal | 2 | 3,183 | 126 | 170 |
| ruby | ruby-sapphire | 3 | 1,530 | 103 | 129 |
| sapphire | ruby-sapphire | 3 | 1,527 | 104 | 129 |
| emerald | emerald | 3 | 1,647 | 117 | 158 |
| firered | firered-leafgreen | 3 | 2,117 | 139 | 140 |
| leafgreen | firered-leafgreen | 3 | 2,117 | 139 | 140 |
| colosseum | colosseum | 3 | 83 | 29 | 55 |
| xd | xd | 3 | 104 | 40 | 100 |
| diamond | diamond-pearl | 4 | 4,392 | 161 | 277 |
| pearl | diamond-pearl | 4 | 4,392 | 161 | 278 |
| platinum | platinum | 4 | 4,231 | 163 | 290 |
| heartgold | heartgold-soulsilver | 4 | 6,215 | 172 | 284 |
| soulsilver | heartgold-soulsilver | 4 | 6,215 | 172 | 284 |
| black | black-white | 5 | 2,696 | 89 | 243 |
| white | black-white | 5 | 2,696 | 89 | 243 |
| black-2 | black-2-white-2 | 5 | 3,850 | 137 | 294 |
| white-2 | black-2-white-2 | 5 | 3,850 | 137 | 293 |
| x | x-y | 6 | 1,470 | 79 | 358 |
| y | x-y | 6 | 1,470 | 79 | 357 |
| omega-ruby | omega-ruby-alpha-sapphire | 6 | 526 | 121 | 146 |
| alpha-sapphire | omega-ruby-alpha-sapphire | 6 | 526 | 121 | 146 |
| sun | sun-moon | 7 | 891 | 99 | 253 |
| moon | sun-moon | 7 | 890 | 98 | 251 |
| ultra-sun | ultra-sun-ultra-moon | 7 | 1,216 | 123 | 378 |
| ultra-moon | ultra-sun-ultra-moon | 7 | 1,216 | 123 | 377 |
| lets-go-pikachu | lets-go-pikachu-lets-go-eevee | 7 | 693 | 65 | 125 |
| lets-go-eevee | lets-go-pikachu-lets-go-eevee | 7 | 693 | 65 | 125 |
| sword | sword-shield | 8 | 10,796 | 165 | 396 |
| shield | sword-shield | 8 | 10,797 | 165 | 397 |
| the-isle-of-armor-sword | the-isle-of-armor | 8 | 7,150 | 109 | 299 |
| the-isle-of-armor-shield | the-isle-of-armor | 8 | 7,148 | 109 | 299 |
| the-crown-tundra-sword | the-crown-tundra | 8 | 5,618 | 110 | 424 |
| the-crown-tundra-shield | the-crown-tundra | 8 | 5,571 | 110 | 424 |
| **brilliant-diamond** | brilliant-diamond-shining-pearl | 8 | **0** | 0 | 0 |
| **shining-pearl** | brilliant-diamond-shining-pearl | 8 | **0** | 0 | 0 |
| **legends-arceus** | legends-arceus | 8 | **0** | 0 | 0 |
| **scarlet** | scarlet-violet | 9 | **0** | 0 | 0 |
| **violet** | scarlet-violet | 9 | **0** | 0 | 0 |
| **the-teal-mask-scarlet** / **-violet** | the-teal-mask | 9 | **0** | 0 | 0 |
| **the-indigo-disk-scarlet** / **-violet** | the-indigo-disk | 9 | **0** | 0 | 0 |
| **legends-za** | legends-za | 9 | **0** | 0 | 0 |
| **mega-dimension** | mega-dimension | 9 | **0** | 0 | 0 |
| **champions** | champions | 9 | **0** | 0 | 0 |

Notes:

- **No game with zero rows has any encounter data in PokeAPI.** `encounter_aggregate(where:{version:{versiongroup:{generation_id:{_eq:9}}}})` returns 0. REST agrees: `GET /api/v2/pokemon/906/encounters` (Sprigatito) returns `[]`.
- **Sword/Shield does have data now.** Review note 02 (F-01) says PokeAPI has none for SwSh; that is out of date. The SwSh data, including both DLCs and Max Raids, landed in July 2026 (PokeAPI PRs #1610, #1613, issue #1459). REST confirms: `/pokemon/819/encounters` (Skwovet) lists sword, shield and all four DLC versions.
- **ORAS is partial.** 526 rows across 121 areas is far below its neighbours. Routes 101 to 110 were added on 2026-11-20 (PR #1732), and surfing and fishing in an earlier part (#1542).
- **Known open gaps** (open issues in PokeAPI/pokeapi): Hisui encounter data (#1017, open since 2024), missing trade encounters (#1451), missing shaking-grass encounters in XY/SM/USUM (#1454), SwSh held items (#1697), single-encounter pokemon (#695).
- PokeAPI has 66 encounter methods and 363 encounter condition values (`encountermethod_aggregate`, `encounterconditionvalue_aggregate`). The current build maps only 9 methods (review note 02, F-21).
- The current `LOCATION_QUERY` filters encounters to Gen 1 and Gen 2 versions only (review note 02, F-01). Removing the filter gives the table above.

## 4. Evolution-condition fields

Schema from GraphQL introspection (`{ __type(name:"pokemonevolution") { fields { name type { name ofType { name } } } } }`) and the Django model `PokemonEvolution` in `pokemon_v2/models.py`. "Rows" is the count of the 702 rows where the field is non-null (or true, for booleans), from `pokemonevolution_aggregate(where:{<field>:{_is_null:false}})`.

| Field (GraphQL column / relationship) | REST key | Meaning | Rows |
|---|---|---|---|
| `evolutiontrigger` | `trigger` | 18 triggers: level-up, trade, use-item, shed, spin, tower-of-darkness, tower-of-waters, three-critical-hits, take-damage, in-battle-level-up, agile-style-move, strong-style-move, recoil-damage, use-move, three-defeated-bisharp, gimmighoul-coins, meltan-candies, unclassified | 702 |
| `pokemonspecy` (`evolved_species_id`) | the chain node | Species evolved into | 702 |
| `versiongroup` (`version_group_id`) | `version_group` | Version group the method applies from | 702 |
| `is_default` | `is_default` | Marks the current method when a species has several rows (for example, Sylveon's X/Y affection row is false and its SwSh happiness row is true) | 641 true |
| `min_level` | `min_level` | Minimum level | 421 |
| `item` (`evolution_item_id`) | `item` | Item used | 95 |
| `ItemByHeldItemId` (`held_item_id`) | `held_item` | Item held | 84 |
| `time_of_day` | `time_of_day` | `""`, `day`, `night`, `dusk`, `full-moon` | 89 non-empty |
| `min_happiness` | `min_happiness` | Friendship | 20 |
| `gender` (`gender_id`) | `gender` | Required gender | 14 |
| `location` (`location_id`) | `location` | Required location | 31 |
| `move` (`known_move_id`) | `known_move` | Must know this move | 16 |
| `type` (`known_move_type_id`) | `known_move_type` | Must know a move of this type | 2 |
| `min_beauty` | `min_beauty` | Beauty | 3 |
| `min_affection` | `min_affection` | Affection | 1 |
| `relative_physical_stats` | `relative_physical_stats` | Attack vs Defense: 1, 0, -1 | 3 |
| `PokemonspecyByPartySpeciesId` (`party_species_id`) | `party_species` | Species in party (Mantine needs Remoraid) | 1 |
| `TypeByPartyTypeId` (`party_type_id`) | `party_type` | Type in party (Pangoro needs Dark) | 1 |
| `PokemonspecyByTradeSpeciesId` (`trade_species_id`) | `trade_species` | Trade partner (Escavalier, Accelgor) | 2 |
| `needs_overworld_rain` | `needs_overworld_rain` | Raining | 2 |
| `turn_upside_down` | `turn_upside_down` | Hold console upside down (Malamar) | 1 |
| `needs_multiplayer` | `needs_multiplayer` | Level up in Union Circle (Palafin) | 1 |
| `near_special_rock` | `near_special_rock` | Moss/Ice Rock and similar | 12 |
| `region` (`region_id`) | `region` | Region where the evolution happens, for regional forms (Alola Raichu, Hisui Typhlosion, Galar Weezing) | 13 |
| `required_pokemon_form` | `required_pokemon_form` | Form that must evolve (`meowth-alola`, `burmy-plant`, `sinistea-antique`) | 128 |
| `evolved_pokemon_form` | `evolved_pokemon_form` | Form produced (`persian-alola`, `toxtricity-amped`, `maushold-family-of-four`) | 178 |
| `usedmove` (`used_move_id`) | `used_move` | Use a move N times (Annihilape: Rage Fist; Wyrdeer, Overqwil in Legends: Arceus) | 4 |
| `min_move_count` | `min_move_count` | Number of times for `used_move` | 4 |
| `min_steps` | `min_steps` | Steps walked with the Let's Go feature (Pawmot, Brambleghast, Rabsca) | 3 |
| `min_damage_taken` | `min_damage_taken` | Damage taken (Runerigus, Basculegion) | 4 |
| `nature_bitmask` | `allowed_natures` (list) | Allowed natures. Bit *i* is nature id *i*+1 (checked: Toxtricity Amped `10473025` decodes to ids 1,7,10,11,12,15 to 21,24, matching REST) | 2 |
| `condition_expression` | `condition_expression.expression` | RPN expression on hidden values, for example `EC 100 % 0 ==` (Maushold), `PID 16 >> 10 % 4 <=` (Silcoon), `SPIN_DIR 0 == SPIN_SEC 5 < &&` (Alcremie). GraphQL gives `""` when empty, REST gives `null` | 71 non-empty |
| `percentage_chance` | `condition_expression.percentage_chance` | Chance in percent (Maushold 99/1, Silcoon/Cascoon 50) | 8 |

Not on evolution rows, so a consumer must derive them: the alternate-form transformations (Rotom, Deoxys) are not evolutions; an open PR adds them to chains (#1658).

What the current build drops: `pokeapi.ts` fetches only 16 of these fields. It never requests `trade_species`, `party_species`, `region`, `version_group`, `required_pokemon_form`, `evolved_pokemon_form`, `is_default`, or any of the newer fields, and `evolutions.ts` never maps `time_of_day` (review note 02, F-02, F-03, F-05).

Spot check (GraphQL), Espeon row: `{"time_of_day":"day","min_happiness":160,"versiongroup":"gold-silver","required_pokemon_form":"eevee","evolutiontrigger":"level-up"}`. Persian has two rows: `red-blue` level 28, and `sun-moon` with `required_pokemon_form: meowth-alola`, `evolved_pokemon_form: persian-alola`, happiness 160.

Evolution data per version group (rows): red-blue 72, gold-silver 50, ruby-sapphire 62, diamond-pearl 65, black-white 83, x-y 90, ORAS 5, sun-moon 51, USUM 1, LGPE 1, sword-shield 115, the-isle-of-armor 4, BDSP 9, legends-arceus 34, scarlet-violet 53, the-teal-mask 3, the-indigo-disk 2, legends-za 2. The field was filled for newer games on 2026-11-17 (PR #1726).

## 5. Form-level learnsets

`pokemonmove` keys on `pokemon_id`, and `pokemon` has one row per battle-distinct form (1,351 rows: 1,025 defaults, 326 non-default). Columns: `id, pokemon_id, move_id, move_learn_method_id, version_group_id, level, order, enhancement_level`.

```graphql
{ all: pokemonmove_aggregate { aggregate { count(columns: pokemon_id, distinct: true) } }
  forms: pokemonmove_aggregate(where:{pokemon:{is_default:{_eq:false}}}) {
    aggregate { rows: count mons: count(columns: pokemon_id, distinct: true) } }
  nomoves: pokemon(where:{_not:{pokemonmoves:{}}}) { name } }
```

Result: 1,317 pokemon have moves. 292 non-default forms carry 66,546 rows. The 34 pokemon with no moves are all `*-gmax`.

Spot checks (rows in scarlet-violet / legends-za): `raichu-alola` 78/52, `wooper-paldea` 70/0, `tauros-paldea-combat-breed` 57/0, `ursaluna-bloodmoon` 72/0, `ogerpon-wellspring-mask` 64/0, `terapagos-stellar` 64/0, `rotom-wash` 53/43, `charizard-mega-x` 0/61.

Limits:

- Cosmetic forms that only exist in `pokemonform` (1,579 rows) have no `pokemon` row and so no learnset. They share their base pokemon's moves.
- Megas have learnsets only where a game lists them separately (Legends: Z-A).
- `enhancement_level` is set on 9,174 rows: Legends: Arceus mastery level and Legends: Z-A plus level.

Rows per version group (`versiongroup { pokemonmoves_aggregate { aggregate { count mons: count(columns: pokemon_id, distinct: true) } } }`):

| Version group | Gen | Rows | Pokemon |
|---|---|---|---|
| red-blue, red-green-japan, blue-japan | 1 | 4,128 each | 151 |
| yellow | 1 | 4,152 | 151 |
| gold-silver / crystal | 2 | 9,056 / 9,286 | 251 |
| ruby-sapphire / emerald / colosseum / xd / firered-leafgreen | 3 | 13,955 / 19,304 / 12,976 / 15,694 / 16,486 | 389 to 390 |
| diamond-pearl / platinum / heartgold-soulsilver | 4 | 26,301 / 30,897 / 32,216 | 501 to 508 |
| black-white / black-2-white-2 | 5 | 33,756 / 41,544 | 667 / 673 |
| x-y / omega-ruby-alpha-sapphire | 6 | 42,886 / 54,392 | 784 / 811 |
| sun-moon / ultra-sun-ultra-moon / lets-go | 7 | 49,542 / 62,021 / 5,776 | 944 / 959 / 188 |
| sword-shield / brilliant-diamond-shining-pearl / legends-arceus | 8 | 44,207 / 25,678 / 5,449 | 750 / 508 / 261 |
| the-isle-of-armor / the-crown-tundra | 8 | 0 / 0 | 0 |
| scarlet-violet | 9 | 54,266 | 870 |
| the-teal-mask / the-indigo-disk | 9 | 0 / 0 | 0 |
| legends-za | 9 | 23,776 | 512 |
| mega-dimension | 9 | 0 | 0 |
| champions | 9 | 19,810 | 319 |

DLC version groups hold no learnset rows. DLC pokemon (Ogerpon, Terapagos, Pecharunt) appear under `scarlet-violet`, so a consumer cannot tell base-game from DLC learnsets.

Learn methods with row counts: machine 389,115, level-up 169,169, tutor 53,143, egg 33,598, train 19,810 (Champions only), reminder 494, xd-purification 332, form-change 82, zygarde-cube 50, light-ball-egg 13, stadium-surfing-pikachu 4, colosseum-purification 0, xd-shadow 0. Scarlet/Violet uses level-up, egg, machine, light-ball-egg, form-change and reminder.

Switch-era learnsets were reworked on 2026-11-17 (PR #1718, "switch-learnsets"), so counts here may differ from older snapshots. Ticket 005 does the full fetch.

## 6. Sprite object layout and how to tell which variants exist

`pokemonsprites.sprites` (GraphQL, one row per `pokemon`) and `pokemon.sprites` (REST) are the same JSON. Form-level sprites are in `pokemonformsprites.sprites` (REST `/pokemon-form/{id}`). Values are full URLs under `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/`.

Layout (Pikachu: 247 leaf keys, 243 non-null):

```
sprites
  front_default, front_shiny, front_female, front_shiny_female,
  back_default,  back_shiny,  back_female,  back_shiny_female        (8 keys, PNG)
  other
    dream_world      { front_default, front_female }                  (SVG)
    home             { front_default, front_shiny, front_female, front_shiny_female }
    official-artwork { front_default, front_shiny, versions{...} }
    showdown         { same 8 keys as top level }                     (GIF)
  versions
    generation-i     { red-blue, yellow, red-green-japan }
    generation-ii    { gold, silver, crystal{..., animated} }
    generation-iii   { ruby-sapphire, emerald{animated}, firered-leafgreen, icons }
    generation-iv    { diamond-pearl, platinum, heartgold-soulsilver (each + animated), icons }
    generation-v     { black-white{animated}, icons{animated} }
    generation-vi    { x-y, omega-ruby-alpha-sapphire, icons }
    generation-vii   { ultra-sun-ultra-moon, lets-go-pikachu-lets-go-eevee{icons}, icons }
    generation-viii  { sword-shield{icons}, brilliant-diamond-shining-pearl{icons}, legends-arceus{icons} }
    generation-ix    { scarlet-violet{icons}, legends-za{icons}, champions{icons} }   (WEBP, icons PNG)
```

Each game node uses a subset of the same 8 front/back by default/shiny/female key names. Gen 1 nodes use their own keys instead: `front_gray`, `front_transparent`, `front_transparent_gray`, `back_*` equivalents, and on yellow `front_gbc`/`back_gbc` (10 keys).

**How to tell what exists.** The build resolves every key against a manifest of files in the sprites repo, and writes `null` when the file is missing. From `data/v2/utils/media.py` in PokeAPI/pokeapi:

```python
def file_path_or_none(file_name: str, image_file: bool = True) -> str | None:
    ...
    return MEDIA_DIR.format(file_name=file_name) if file_name in RESOURCE_IMAGES else None
```

`RESOURCE_IMAGES` is loaded from `https://pokeapi.github.io/sprites/manifest.json.gz` (fallback: the latest GitHub release asset of PokeAPI/sprites). So:

- non-null value means the file was in the manifest at build time;
- `null` means no such file;
- the manifest is the authoritative list. At fetch time it had 107,764 paths (103,462 under `pokemon/`; Gen 9 game folders: scarlet-violet 5,399, legends-za 3,602, champions 2,840), `last-modified: Mon, 30 Nov 2026 07:53:20 GMT`, 339 KB gzipped.

Sprite lookups try `<pokemon_id>` first, then `<species_id>-<form suffix>`, so form rows can reuse a base file name. A sprite added to the sprites repo only appears in the API after the next PokeAPI rebuild (the sprites repo added a hook to trigger one, PR #304, 2026-11-13).

The docs point to a [Sprites Finder](https://pokeapi.github.io/sprites/) and an [audit page](https://pokeapi.github.io/sprites/audit.html) (source `src/content/docs/sprites.mdx`).

Practical consequence for pkdex: no HEAD requests are needed for PokeAPI sprites. Read the JSON, or test paths against the manifest.

## 7. Update cadence and a version signal for CI

### Cadence

- PokeAPI/pokeapi master gets data commits several times a week (40 commits between 2026-11-11 and 2026-11-23: encounters, evolution conditions, learnsets, flavor text, form names). Tagged releases are rare (last numbered release 2.9.0, 2025-01-31), so tags are useless as a signal.
- Pipeline: a merge to pokeapi master runs CircleCI `deploy` (`.circleci/config.yml`), which runs `Resources/scripts/updater.sh`, regenerates JSON and opens a PR on PokeAPI/api-data. A weekly cron (`0 0 * * 1`) rebuilds the `staging` branch.
- PokeAPI/api-data master had 14 "[Updater Bot] Regenerate data" commits between 2026-10-06 and 2026-11-30.
- Each push to api-data master triggers its `update-gql-v1beta2-data.yml` workflow, which SSHes to the GraphQL VM and runs `make update-graphql-data-prod`.
- **GraphQL can lag REST.** That workflow failed on every run from 2026-11-15 to 2026-11-18 (8 runs) before succeeding again. During those days REST served new data and GraphQL served old data.

### Version signal

`GET https://pokeapi.co/api/v2/meta`:

```json
{"deploy_date":"1795441227","hash":"de6760be38b60a3024f1d9054330ff265f0dc619","tag":null}
```

`deploy_date` is a Unix time (2026-11-23 13:40:27 UTC). `hash` is the PokeAPI/pokeapi commit that built the deploy; it matched pokeapi master HEAD on the day of research. Every REST response also carries `x-pokeapi-hash` and `x-pokeapi-deploy-date` headers (seen on `/api/v2/pokemon/1/`). `/meta` is cached for 24 hours (`max-age=86400`).

GraphQL exposes no version field or header. Options for CI:

1. Watch `/api/v2/meta` `hash`. Store it in the snapshot manifest and rebuild when it changes. Cheap, no rate limit. It tracks REST, not GraphQL.
2. Watch PokeAPI/api-data master HEAD (`gh api repos/PokeAPI/api-data/commits/master --jq .sha`). This is the commit that triggers the GraphQL reload.
3. Before trusting a GraphQL fetch, confirm the GraphQL reload succeeded: check the latest run of `update-gql-v1beta2-data.yml` in api-data for `conclusion: success` on the current HEAD, or compare a few `_aggregate` counts with REST list `count`s.

The current CI gate (`.github/workflows/rebuild-data.yml`) compares only @pkmn versions (review note 01, finding 15), so PokeAPI changes never trigger a rebuild.

## Sources

- PokeAPI docs site source, [PokeAPI/pokeapi.co](https://github.com/PokeAPI/pokeapi.co): `src/content/docs/graphql.mdx`, `v2/index.mdx`, `sprites.mdx`, `about.md`. Rendered at pokeapi.co/graphql, pokeapi.co/v2, pokeapi.co/sprites. The old `pokeapi.co/docs/v2` and `/docs/graphql` URLs now return 404.
- [PokeAPI/pokeapi](https://github.com/PokeAPI/pokeapi) at `de6760b`: `graphql/v1beta2/metadata/` (Hasura permissions), `pokemon_v2/models.py` (`PokemonEvolution`, `PokemonMove`, `PokemonForm`), `data/v2/utils/media.py` (sprite resolution), `.circleci/config.yml`, commit log, issues #695, #1017, #1451, #1454, #1459, #1697, PRs #1542, #1610, #1613, #1658, #1718, #1726, #1732.
- [PokeAPI/api-data](https://github.com/PokeAPI/api-data): commit log, `.github/workflows/update-gql-v1beta2-data.yml`, Actions run history.
- [PokeAPI/sprites](https://github.com/PokeAPI/sprites): commit log; `https://pokeapi.github.io/sprites/manifest.json.gz`.
- Live: `https://graphql.pokeapi.co/v1beta2` (about 30 small queries, all shown above) and `https://pokeapi.co/api/v2` (`/meta`, `/pokemon/1/`, `/pokemon/25/`, `/pokemon/{25,819,906}/encounters`, `/evolution-chain/{67,446,485}/`, list counts), 2026-12-01.
- Review notes: `review/01-ingestion-core.md` (findings 1, 14, 15), `review/02-ingestion-secondary.md` (F-01, F-02, F-03, F-05, F-21).
