---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796130306
claimed_at: 2026-12-01T13:05:34Z
assets: [../assets/005-full-learnset-fetch.md]
---

# Fetch the full PokeAPI learnset set

## Question

The learnset query stops at PokeAPI's 100,000-row cap (`scripts/utils/pokeapi.ts`, `LEARNSET_SUPPLEMENT_QUERY`). Page it with `order_by: {id: asc}` plus `limit`/`offset`, checked against `_aggregate.count` (see [002 asset](../assets/002-pokeapi-coverage.md); GraphQL allows 100 calls per hour per IP). Fetch all rows (about 666k) into a scratch file outside `data/`, and record:
- row count
- species and forme coverage
- distinct learn methods and version groups
- raw size, and size merged into the current format

The learnset model, sprite model, pipeline and distribution tickets wait on these numbers. Don't change `data/`.

Evidence: [01-ingestion-core.md](../assets/review/01-ingestion-core.md), [03-data-accuracy.md](../assets/review/03-data-accuracy.md) (size analysis).

## Answer

All 665,810 `pokemonmove` rows came back in 16 GraphQL calls (count, 14 pages of 50k, one lookup). The fetched total matches `_aggregate.count`, ids run 1 to 665,810, and no rows are exact duplicates. The census is in [005 asset](../assets/005-full-learnset-fetch.md). Scratch output is in `.temp/learnsets/`, and `data/` is unchanged.

- Row count: 665,810 rows covering 834 moves.
- Coverage: 1,317 of 1,351 `pokemon` rows have moves (1,025 default, 292 non-default). All 1,025 species are covered. The 34 without moves are all `-gmax`. Merged into pkdex keys, 1,103 of 1,150 learnsets get PokeAPI rows. 208 PokeAPI forms (55,283 rows) match no key: 97 megas, plus default forms whose suffix pkdex drops (`deoxys-normal`, `giratina-altered`). That gap belongs to the Canonical ID scheme ticket.
- Methods: 11 of 13 declared methods have rows. Machine has 389,115 and level-up 169,169. `train` (19,810) exists only in `champions`. `order` and `enhancement_level` carry data and are not modelled yet.
- Version groups: 27 of 32 have rows. The five DLC groups have none. Gen 9 has 97,852 rows across `scarlet-violet`, `legends-za` and `champions`.
- Sizes: raw rows are 152.4 MB minified (5.27 MB gzip). Merged in the current format, the file is 915,896 records: 168.8 MB pretty, 81.0 MB minified, 2.75 MB gzip. The current file is 55.9 MB.

`fetchLearnsetSupplements` now pages through `gqlPaged`, so the build no longer truncates. Running the build in the current format would write the 169 MB file, so the Learnset model ticket must settle the format before the next data rebuild. Excluded: any change to `data/`, and the default-form slug fix, which the Canonical ID scheme ticket owns.

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | implement 4m, audit 1m (2 rounds), gate 53s | tools 53 (5 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 127k | cost $1.69 sonnet-5-5 + $0.02 haiku-5-5
