---
type: task
blocked_by: []
claimed_by:
assets: [../assets/batch-d-report.md, ../assets/source-checklist-2026-12-10.md]
---

# Add a wild zone record for Legends: Z-A and Legends: Arceus

## Question

Row D4 of [the source checklist](../assets/source-checklist-2026-12-10.md). Serebii's Z-A `wildzones` and Arceus `massoutbreaks` pages list species per zone and nothing else. `WildLevel` has no place and `Encounter` needs a method, rate and level. Where do the lists go?

## Answer

The user decided to add a small record type, `WildZone`, species ids only, from the `serebii` source.

- `WildZone` is `{ version, forme, kind, zone }`, in `indexes/forme-wild-zones/{formeId}.json` and as `EncounterBlock.wildZones` beside `wildLevels` for the `species-and-levels*` games. `kind` is `wild-zone` (Z-A, `zone` `wild-zone-<n>`) or `mass-outbreak` (Arceus, `zone` the area's id from `tables/serebii-names.json`). No new coverage state, no new field on `Game`: only Legends: Arceus and Legends: Z-A have rows, which the type and docs say.
- The pages name species. A row goes to the species' base forme when it is on the game's roster and PKHeX's file lists the species' form 0, and to the one roster forme when the base is not on the roster and the file lists no form 0. Nine Hisuian-only species of Arceus take their Hisuian forme. Vivillon in two Z-A zones is left out (ambiguous), and is listed in the build report. Nothing is guessed.
- Cross-check: every species is in PKHeX's `encounter_za` (171 of 171) and `encounter_la` (148 of 148) file. The build fails if one is not.
- Count: 450 rows for 291 formes (223 Z-A, 227 Arceus). 20 Z-A zones, 5 Arceus areas.
- API: additive (`EncounterBlock.wildZones` optional, a new exported `WildZone` and `WildZoneKind`). The schema version stays 2 and the schema fingerprint and `api/pkdex.d.ts` were regenerated.

The pages, the checks and the open points are in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-10-encounters-and-held-items-batch-d) and [the report](../assets/batch-d-report.md).

Verification: fixture build 0 errors. `bun test` 1,426 pass, 1 skip, 2 fail on the full run; the 2 are the "real build" tests, which need no `data/` folder and fail only while a fixture build leaves one. `bun run typecheck` and `bun run docs:check` clean.
