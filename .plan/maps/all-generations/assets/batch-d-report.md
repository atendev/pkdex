# Batch D report: encounter and held item web sources

Checked on 2026-12-10, branch `wayfinder/batch-d`, stacked on `wayfinder/batch-c`. Every request used the client name `pkdex-data-build`, waited at least three seconds between requests and stayed well under a few dozen pages per site. Fetched files were kept outside the repository and treated as data. The manifest hash was refreshed by hand: `manifests/source-manifest.json` has the four new `serebii` pages, and `build-manifest.json` has the new `sourceManifest.sha256`. The data file hashes in `build-manifest.json` wait for the next full build, which is the only thing that refreshes them.

## Access and terms

| Source | `robots.txt` | Terms | Verdict |
|---|---|---|---|
| Serebii | Disallows `/hidden/ranch/` and `/crossword/` only | No terms page; "All Content is (c) Copyright of Serebii.net". The user approved it as a `community-compiled`, manual, numbers-only input in batch C. | Used (D3, D4) |
| pokemondb | Allows `/location/` | About page: "Can I use some content from your site? In general, no." | Not used (D1). No data page fetched. |
| Hematite sheet | n/a | Public sheet; readable tab is notes and a fan-theory mapping, its data is PKHeX's | Not used (D5) |
| PowerPyx | n/a | Terms forbid copying without permission; 243 pages | Not used (D5) |

No site answered with a 403 or 429.

## Results

| Row | Result |
|---|---|
| D1 pokemondb Paldea | Not used (terms). |
| D2 Serebii BDSP routes | Sampled, not added. 7 pages, 387 of 387 rows inside PKHeX's BD and SP ranges. User decision: do nothing for now. |
| D3 BDSP and SV wild held items | Added to the `serebii` source. BD and SP 179 rows each (162 species), Scarlet and Violet 40 each. Those games are now `present`. |
| D4 Z-A zones and Arceus outbreaks | Added as the new `WildZone` record (user decision, ticket 108). 450 rows for 291 formes. |
| D5 Hematite and PowerPyx | Not used. |

### D3 detail

- BDSP: 172 of 172 species on the page have the same item slot count as PKHeX's `personal_bdsp`, slot 0 at 50% and slot 1 at 5%, and slug to item number is one to one. 10 species show 90% (the same item in both slots) and PKHeX does not confirm them, so they are left out: lapras, snorlax, mew, shuckle, miltank, celebi, castform, jirachi, munchlax, shaymin.
- Scarlet and Violet: 43 rows on the page, 40 shipped. Oricorio is left out (named in the held coverage note). No second source.
- `leek` maps to PokeAPI's `stick`. PokeAPI rows win on the same item and game.

### D4 detail

- Z-A: 20 zones, 171 species, 225 zone-species pairs. Arceus: 5 areas, 148 species (46, 44, 44, 48, 45 per area). The earlier count of 146 was from the page text; the parsed lists give 148.
- Every species is in PKHeX's za and la wild files.
- Placement: the base forme where it is on the roster and it is the only forme or the species has a base form; the Hisuian-only species of Arceus go to their Hisuian forme (only where the roster holds just that forme); an ambiguous case is left out and reported. Only Vivillon in Z-A zones 13 and 20 is left out. Mega and regional formes in Z-A follow the same rule.
- The record holds species and zone ids only: no rates, levels, times or weather.

### D2 detail and options

A full pull is about 75 pages (30 routes plus about 45 areas), and the rows need a PokeAPI area join. Options for BDSP, if wanted:

1. Allow `WildLevel` rows and `Encounter` rows in one game (BDSP `partial`).
2. After a full pull, replace BDSP wild levels with Serebii rows.
3. A separate BDSP record keyed by place string.
4. Do nothing (chosen).

## Counts, fixture build

| | Before | After |
|---|---|---|
| `no-source` markers | 10,085 | 10,085 |
| held item coverage `present` | 27 | 31 |
| held item coverage `not-in-sources` | 20 | 16 |
| held item coverage `absent` | 6 | 6 |
| BD, SP held rows | 0 | 179, 179 |
| Scarlet, Violet held rows | 0 | 40, 40 |
| `WildZone` rows | 0 | 450 (Z-A 223, Arceus 227), 291 formes |
| `indexes/forme-wild-zones` files | 0 | 291 |

Encounter coverage is unchanged (present 39, partial 2, species-and-levels 5, species-and-levels-shared 2, none 5). No new conflicts.

## Open decisions

1. D2 schema options above.
2. Whether PKHeX's BDSP item slots should replace Serebii as the `game-data` source for BD and SP held items (they give item and slot chance for 162 of the species).
3. Vivillon pattern placement in two Z-A zones.
4. The 10 BDSP species at 90% and Oricorio.

## Verification

See the final test run recorded in ticket 108. `bun run typecheck` and `bun run docs:check` clean after the last edit.
