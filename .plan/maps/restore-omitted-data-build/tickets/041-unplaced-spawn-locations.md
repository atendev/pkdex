---
type: grilling
blocked_by: []
assets: [041-unplaced-spawn-locations-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T13:45:46Z
---

# Place the spawn rows PokeAPI has no location for

## Question

Colonnade Hollow, Crevasse Passage and Secret Hollow have no PokeAPI location, so 19 spawn rows are left out. Should they ship as our own locations, or stay a listed gap? [Ship Paldea, Hisui and Z-A spawns and the Pokéwalker](./018-wild-places.md) found it.

## Answer

All three ship as locations of pkdex's own, beside the seven of [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md), which makes ten. Every choice was made by the grilling stand-in (decided in auto mode). Options, evidence and audit: [report](../assets/041-unplaced-spawn-locations-report.md).

| Location ID | Name | `region` | Page rows | Shipped rows |
| --- | --- | --- | --- | --- |
| `colonnade-hollow` | Colonnade Hollow | `paldea` | 16 | 30: 15 each in Scarlet and Violet |
| `crevasse-passage` | Crevasse Passage | `hisui` | 2 | 2 |
| `secret-hollow` | Secret Hollow | `hisui` | 1 | 1 |

Reason: the rows are already read, and only PokeAPI's location is missing. Legends: Arceus has Crevasse Passage and Secret Hollow in its own numbered list of place names (89 and 113 in PKHeX's text file). Colonnade Hollow is a named landmark with its own Bulbapedia page and spawn table.

- No areas, like the other seven. A `WildPlace` row needs only `location`.
- The build fails if PokeAPI adds any of the ten, with or without `paldea` or `hisui` in the name.
- The list stays fixed. A page that joins to no location still stops the build, and a ticket decides each new place. No rule makes locations by itself, because a renamed page would then become a permanent ID.
- PKHeX's numbers 89 and 113 stay out of `tables/pkhex-locations.json`. No shipped row uses them, and the build report lists any that appear.

Excluded: a listed gap, which would leave out rows that have a source. Also excluded: Colonnade Hollow's rows under West Province (Area Two), because nothing on a row would tell the cave's spawns from the area's.

### For the build ticket

Nothing is built yet. A new ticket, "Ship the three own locations for unplaced spawn rows", does this:

- `OWN_LOCATIONS` in `scripts/build/encounters.ts` holds ten places, each with its region. Today the build writes `paldea` for all, and its check strips only `paldea`.
- `UNPLACED_PAGES` in `scripts/history/spawnRows.ts` goes away. An unplaced page is always an error.
- Tests: the PokeAPI check for all ten, with a prefixed name for each region and no false match today; rows at the three places, with Larvitar only in Scarlet and Bagon only in Violet.
- Docs: `CONTEXT.md` and `CHANGELOG.md` say ten and name the new places. `docs/limitations.md` drops the gap, keeps the sentence on Combee's alpha level and updates the row counts, and its list of our own locations names all ten. It also says that Colonnade Hollow's name rests on Bulbapedia, is not in the game's numbered place list, and is in West Province (Area Two) by that page.
- Done when a build from the source cache ships all 33 rows. If a check removes one, the docs list it with the reason.
