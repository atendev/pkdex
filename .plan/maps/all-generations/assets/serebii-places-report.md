# Serebii places report: Scarlet and Violet, Teal Mask, Indigo Disk

Checked on 2026-12-10, branch `wayfinder/serebii-places` (off `wayfinder/all-generations-master`). Numbers, ids and field names only; no page text is quoted. Follows [ticket 112](../tickets/112-serebii-paldea-encounters.md) and its [report](./serebii-encounters-report.md): the user approved options P2 and S1 (a record keyed by location, no area, species by place). Ticket: [113](../tickets/113-serebii-places-scarlet-violet.md).

## Access

- `robots.txt` read first: it disallows only `/hidden/ranch/` and `/crossword/`. No terms page. Client name `pkdex-data-build`, at least 3 seconds between requests, no personal or project detail sent.
- 79 requests of the 80 allowed: `robots.txt`, the three map indexes (Paldea, Kitakami, Terarium) and 75 area pages (50, 18 and 7). No 403, no 429.
- Only pages that join to a PokeAPI location were fetched. Nothing is outstanding for a later run. Serebii `/pokearth/hisui/*` was not touched. No other site was used.

## Pages

| Map | Index pages | Joined and fetched | Not joined (not fetched) |
| --- | --- | --- | --- |
| Paldea | 56 | 50 | Great Crater of Paldea, Zero Gate, Research Stations 1 to 4 |
| Kitakami | 18 | 18 | none |
| Terarium | 8 | 7 | Blueberry Academy |

PokeAPI Terarium locations with no Serebii page (the four plazas and the League Club Room) have no row.

## Rows

5,827 rows for 554 formes.

| Game | Rows |
| --- | --- |
| Scarlet | 1,610 |
| Violet | 1,622 |
| The Teal Mask | 870 and 873 (Scarlet and Violet versions) |
| The Indigo Disk | 426 and 426 |

By kind: 4,589 `wild`, 1,018 `fixed`, 220 `tera`. A level exists only on `fixed` and `tera` rows (one each). No rate, method, time or area.

## Version rule

The page does not split a wild list by version. The map is the whole region and carries Scarlet-only and Violet-only marker layers. A national number is shipped for one game when it has markers in that game's layer and none in the standard layer or the other game's layer, and for both games of the map otherwise. That is 19 numbers each in Paldea, 2 each in Kitakami and the Terarium. A row for both games can over-state a place where only one version has the Pokémon.

## Cross-checks

- Forme roster of each version group: 0 disagreements. Every forme of a row is on the roster.
- Form numbers and sprite suffixes map through `tables/serebii-names.json` (`placeForms`, `placeTags`), each with a reason. A form with no entry fails the build, and an unused entry fails it too.
- PKHeX's Paldea wild file (`game-data`) wins for `wild` rows. 13 formes are listed as wild at a place that the file has no row for. They have no `wild` row there, and each is an entry in `exceptions/history-conflicts.json` citing ADR 0005: Cacturne, Hippowdon, Sandaconda, Dragonite, Spiritomb, Tsareena and Toxapex (Scarlet and Violet), Swanna, Vikavolt and Snorlax (The Teal Mask), Magnezone, Haxorus and Malamar (The Indigo Disk).
- The PKHeX file has no static encounters, so `fixed` and `tera` rows are not checked against it.

## Fixture build, before and after

| Measure | Before | After |
| --- | --- | --- |
| `no-source` markers | 10,085 | 10,085 |
| Coverage statuses (present, partial, species-and-levels, species-and-levels-shared, none) | 39 / 2 / 5 / 2 / 5 | 39 / 2 / 5 / 2 / 5 |
| Files written | 12,281 | 12,835 |

Six games get `encounterCoverage.wildPlaces: true` and a note. No coverage state changed.

## Left out

- Places with no PokeAPI location: Great Crater of Paldea, Zero Gate, Research Stations 1 to 4, Blueberry Academy.
- Terarium plazas and League Club Room: no Serebii page.
- Gimmighoul, raid dens, trainers and items: not read. `raid` is not a kind.
- 13 formes above with no PKHeX row.

## Tests

Full suite 1440 pass, 11 skip, 0 fail. `bun run typecheck` clean. `bun run docs:check` clean.
