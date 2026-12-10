---
type: task
blocked_by: []
claimed_by:
assets: [../assets/serebii-survey-report.md, ../assets/batch-d-report.md, ../assets/pkhex-wild-index-report.md]
---

# Let a game hold encounter rows and wild level rows

## Question

The Serebii survey and batch D (option a of D2) found that a game with `WildLevel` rows cannot also hold `Encounter` rows: the build failed with `encounter-coverage` for any game that had both. What is the smallest change that lifts that, and what do the coverage states mean afterwards?

## Answer

The user approved the change. A game with both kinds of rows is curated `present` or `partial` and names its wild file with a new optional key, `wildLevels` (`own` or `shared`).

- Coverage: the status keeps describing the encounter rows. `species-and-levels` and `species-and-levels-shared` stay, with the same meaning, for games with wild level rows and no encounter rows. A new state per combination was not added.
- Schema: `Game.encounterCoverage.wildLevels?: 'own' | 'shared'` (type `WildLevelFile`), and the same optional key on `present` and `partial` entries of `tables/encounter-coverage.json`. The encounter block carries `wildLevels` and `wildZones` for such a game, so the client tests `wildLevels !== undefined` as well as the two states.
- Build rule: wild level rows need a `species-and-levels*` state or `present`/`partial` with `wildLevels`. `wildLevels` needs wild level rows, encounter rows and a note citing the file. A `species-and-levels*` game with encounter rows still fails, with a message that names the new form.
- A forme with both: the two lists stay separate. A `WildLevel` row is the file's summary and an `Encounter` row is one place. A forme can have one without the other, and the ranges can differ.
- Output: no game sets the key, so every game's output is byte-identical. The schema fingerprint and `api/pkdex.d.ts` were regenerated, the schema version stays 2, and the CHANGELOG lists it as additive.

Docs: [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-10-a-game-may-hold-encounter-rows-and-wild-level-rows-ticket-111), `docs/maintaining.md`, `docs/limitations.md`.
