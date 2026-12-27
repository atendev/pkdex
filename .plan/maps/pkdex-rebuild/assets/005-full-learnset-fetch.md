# Full PokeAPI learnset fetch: census

Fetched 2026-12-01 13:09 UTC from `https://graphql.pokeapi.co/v1beta2`. Script: `scripts/research/learnset-census.ts`. Outputs go to the gitignored scratch folder `.temp/learnsets/` (`pokemonmove.json`, `lookups.json`, `stats.json`, `learnsets.merged.json`). `data/` was not touched.

## How it was fetched

- `gqlPaged` in `scripts/utils/pokeapi.ts` reads `pokemonmove_aggregate.count` and pages `pokemonmove(order_by: {id: asc}, limit: 50000, offset: k*50000)` until a short page. It then checks that the total equals the aggregate count and that ids strictly increase. `fetchLearnsetSupplements` now goes through it, so the build no longer stops at 100,000 rows.
- Cost: 1 count + 14 pages + 1 lookup query = 16 GraphQL calls, 49.6 seconds of wall time (`time` on the census run). That is 16% of the 100 calls/hour budget.
- The census selects the production fields plus `order`, `enhancement_level` and `pokemon_id`. Lookups (pokemon, species count, version groups, learn methods) are one extra call.

## Row count

| Measure | Value |
|---|---|
| `pokemonmove_aggregate.count` | 665,810 |
| Rows fetched | 665,810 |
| id range | 1 to 665,810, no gaps |
| Exact duplicate rows (pokemon, move, method, version group, level) | 0 |
| Distinct moves | 834 |

## Species and forme coverage

| Measure | Value |
|---|---|
| `pokemon` rows | 1,351 |
| `pokemon` rows with moves | 1,317 |
| Default forms with moves | 1,025 |
| Non-default forms with moves | 292 |
| Species (`pokemonspecies`) | 1,025, all with moves |
| `pokemon` rows without moves | 34, all `-gmax` |

Merged into pkdex's current keys (`POKEAPI_SLUG_MAP` plus `slugify`, the code in `mergeLearnsetSupplement`):

- 1,103 of 1,150 pkdex learnset keys receive PokeAPI rows. 47 get none.
- 208 PokeAPI pokemon (55,283 rows, 8.3%) match no pkdex key and are dropped:
  - 97 megas (23,338 rows). pkdex has no learnset for megas.
  - 111 others (31,945 rows, including `groudon-primal` and `kyogre-primal` with 492). Most are default forms that PokeAPI names with a suffix pkdex drops: `deoxys-normal`, `giratina-altered`, `shaymin-land`, `keldeo-ordinary`, `meowstic-male`, `aegislash-shield`, `toxtricity-amped`, `palafin-zero`, `maushold-family-of-four`. So `deoxys`, `giratina`, `shaymin` and 44 other pkdex keys get no PokeAPI data. `DEFAULT_FORM_SUFFIXES` in `supplement.ts` already lists these suffixes but the learnset merge doesn't use it. Some also come from forms pkdex doesn't key separately (`castform-sunny`, `minior-*`, `pumpkaboo-small`, `greninja-ash`, `zygarde-complete`).
- pkdex keys with no PokeAPI rows: `pichu-spiky-eared`, `deoxys`, `wormadam`, `gastrodon-east`, `giratina`, `shaymin`, `basculin`, `darmanitan`, `darmanitan-galar`, `frillish`, `jellicent`, `tornadus`, `thundurus`, `landorus`, `keldeo`, `meloetta`, `vivillon-fancy`, `vivillon-pokeball`, `pyroar`, `meowstic`, `aegislash`, `pumpkaboo`, `gourgeist`, `zygarde`, `oricorio`, `rockruff-dusk`, `lycanroc`, `wishiwashi`, `mimikyu`, `mimikyu-totem`, `toxtricity`, `sinistea-antique`, `polteageist-antique`, `eiscue`, `indeedee`, `morpeko`, `urshifu`, `basculegion`, `enamorus`, `oinkologne`, `maushold`, `squawkabilly`, `palafin`, `tatsugiri`, `dudunsparce`, `poltchageist-artisan`, `sinistcha-masterpiece`.

## Learn methods

13 methods are declared. 11 have rows.

| Method | Rows | Notes |
|---|---|---|
| machine | 389,115 | |
| level-up | 169,169 | 1,235 at level 0, all in Gen 7+ version groups (most likely evolution moves) |
| tutor | 53,143 | |
| egg | 33,598 | |
| train | 19,810 | All in version group `champions` and nowhere else |
| reminder | 494 | |
| xd-purification | 332 | |
| form-change | 82 | |
| zygarde-cube | 50 | |
| light-ball-egg | 13 | |
| stadium-surfing-pikachu | 4 | |
| colosseum-purification, xd-shadow | 0 | Declared, no rows |

`level` is never null. It is 0 on every non-level-up row. `order` is set on 41,757 level-up rows and nowhere else (most likely move order within a level). `enhancement_level` is set on 9,174 rows: 7,150 in `legends-za` and 2,024 in `legends-arceus` (level-up 8,980, reminder 194). These are probably the mastery (Legends: Arceus) and plus-move (Legends: Z-A) levels; this census did not check the meaning. The current `RawLearnsetSupplement` selects neither field.

## Version groups

32 version groups. 27 have rows. The five DLC groups have none (DLC learnsets are filed under the base game).

| Version group | Gen | Rows | Pokemon |
|---|---|---|---|
| red-blue | 1 | 4,128 | 151 |
| yellow | 1 | 4,152 | 151 |
| red-green-japan | 1 | 4,128 | 151 |
| blue-japan | 1 | 4,128 | 151 |
| gold-silver | 2 | 9,056 | 251 |
| crystal | 2 | 9,286 | 251 |
| ruby-sapphire | 3 | 13,955 | 389 |
| emerald | 3 | 19,304 | 389 |
| firered-leafgreen | 3 | 16,486 | 390 |
| colosseum | 3 | 12,976 | 389 |
| xd | 3 | 15,694 | 389 |
| diamond-pearl | 4 | 26,301 | 501 |
| platinum | 4 | 30,897 | 508 |
| heartgold-soulsilver | 4 | 32,216 | 508 |
| black-white | 5 | 33,756 | 667 |
| black-2-white-2 | 5 | 41,544 | 673 |
| x-y | 6 | 42,886 | 784 |
| omega-ruby-alpha-sapphire | 6 | 54,392 | 811 |
| sun-moon | 7 | 49,542 | 944 |
| ultra-sun-ultra-moon | 7 | 62,021 | 959 |
| lets-go-pikachu-lets-go-eevee | 7 | 5,776 | 188 |
| sword-shield | 8 | 44,207 | 750 |
| brilliant-diamond-shining-pearl | 8 | 25,678 | 508 |
| legends-arceus | 8 | 5,449 | 261 |
| scarlet-violet | 9 | 54,266 | 870 |
| legends-za | 9 | 23,776 | 512 |
| champions | 9 | 19,810 | 319 |
| the-isle-of-armor, the-crown-tundra, the-teal-mask, the-indigo-disk, mega-dimension | 8 and 9 | 0 | 0 |

Rows per generation: 1: 16,536 · 2: 18,342 · 3: 78,415 · 4: 89,414 · 5: 75,300 · 6: 97,278 · 7: 117,339 · 8: 75,334 · 9: 97,852.

Gen 9 holds 97,852 rows across three groups. Only `scarlet-violet` (54,266) is the mainline game. `legends-za` and `champions` would also land under `generation: 9` in the current `LearnRecord`.

## Sizes

| Artifact | Records | Pretty | Minified | gzip (minified) |
|---|---|---|---|---|
| Raw rows, production selection, as PokeAPI returns them | 665,810 | n/a | 152.4 MB | 5.27 MB |
| Current `data/learnsets.json` (Showdown + 100k truncated rows) | 405,369 | 55.9 MB | 26.0 MB | 0.97 MB |
| Showdown base alone (current file minus PokeAPI records) | 305,369 | n/a | 15.4 MB | 0.62 MB |
| Showdown base + all rows merged in the current format | 915,896 | **168.8 MB** | 81.0 MB | 2.75 MB |

The merged pretty file gzips to 3.97 MB. The review's estimate of 150 to 250 MB pretty-printed holds: 168.8 MB, with 8.3% of rows still dropped by the slug mismatch. Mapping the 111 non-mega forms would add about 32k records. At the merged file's average of 184 bytes per pretty record (168,816,824 B / 915,896), that is roughly 6 MB pretty. Megas need a model decision first.

The raw fetch with the census's extra fields is 188.9 MB (`.temp/learnsets/pokemonmove.json`, 188,893,293 B by `ls -l`).

## What this means for later tickets

- **Learnset model.** The current format can't ship the full set (169 MB pretty, 81 MB minified). Machines are 58% of rows. `order` and `enhancement_level` exist and are not modelled. `train` is a Champions-only method, and `generation: 9` mixes three games (Scarlet and Violet, Legends: Z-A, Champions).
- **ID scheme.** 47 pkdex keys get no PokeAPI learnsets because of default-form suffixes. The slug map needs the same default-form handling the species merge has. The Canonical ID scheme ticket owns that fix, since it decides how formes are named and what the build does with unresolved references.
- **Pipeline.** The full learnset costs 15 calls (count + 14 pages). A full snapshot still fits well under 100 calls/hour.
- **Distribution.** Any per-species or per-generation split works from these numbers. Version group and generation are on every row.
