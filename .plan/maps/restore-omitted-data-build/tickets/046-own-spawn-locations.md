---
type: task
blocked_by: []
assets: [046-own-spawn-locations-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T14:36:09Z
---

# Ship the three own locations for unplaced spawn rows

## Question

Build what [Place the spawn rows PokeAPI has no location for](./041-unplaced-spawn-locations.md) decided.

- `OWN_LOCATIONS` in `scripts/build/encounters.ts` holds ten places, each with its region. Today the build writes `paldea` for all, and its check strips only `paldea`.
- `UNPLACED_PAGES` in `scripts/history/spawnRows.ts` goes away. An unplaced page is always an error.
- Tests: the PokeAPI check for all ten, with a prefixed name for each region and no false match today; rows at the three places, with Larvitar only in Scarlet and Bagon only in Violet.
- Docs: `CONTEXT.md` and `CHANGELOG.md` say ten and name the new places. `docs/limitations.md` drops the gap, keeps the sentence on Combee's alpha level and updates the row counts, and its list of our own locations names all ten. It also says that Colonnade Hollow's name rests on Bulbapedia, is not in the game's numbered place list, and is in West Province (Area Two) by that page.

## Done when

- [x] A build from the source cache ships all 33 rows, or the docs list each removed one with the reason
- [x] Tests, type check and `bun run docs:check` pass

## Answer

Colonnade Hollow, Crevasse Passage and Secret Hollow ship as pkdex's own locations, which makes ten. A build from the source cache ships all 33 rows, so the docs list no removed row. An unplaced page now always stops the build. Choices, checks and audit: [report](../assets/046-own-spawn-locations-report.md).

Excluded: a live build from Bulbapedia, and the rewritten `manifests/`.
