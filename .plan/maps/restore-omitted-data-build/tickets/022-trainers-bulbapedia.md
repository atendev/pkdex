---
type: task
blocked_by: [002-loading-and-limits, 007-missing-items, 017-one-time-pokemon, 018-wild-places]
assets: [../assets/022-trainers-bulbapedia-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T20:11:19Z
---

# Ship trainer battles from Bulbapedia

## Question

The `TrainerBattle` shape, `dex.trainers`, per version group `index.json` and parts of up to 800,000 bytes, `classes.json`, the condition and number tables, and the three café, buffet and food court `facility` values.

Implements: [Trainer records](../../restore-omitted-data/tickets/019-trainer-records.md), [How Battle Café, Buffet and Food Court rewards ship](../../restore-omitted-data/tickets/039-cafe-buffet-rewards-shape.md), [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- The Black 2 Biker Zeke example of ticket 019 builds as written.
- A rebuild never renumbers an ID.
- An unknown condition or an unrecorded conflict fails the build.
- No part passes 1 MB.

## Done when

- [x] Every location table and team block is a battle or is listed with a reason.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Trainer battles ship from Bulbapedia. `dex.trainers` (`get`, `list`, `classes`) reads `data/trainers/{versionGroupId}/index.json` and its numbered parts, and `trainers/classes.json`. A run over saved copies of the listed pages gives 6,450 distinct IDs without their numbers and 11,010 index rows in 24 version groups; the largest file is 749,436 bytes.

- **Tables:** `trainer-pages.json` lists the pages, `trainer-ids.json` fixes the numbers, `trainer-conditions.json` turns notes into conditions, `trainer-conflicts.json` records where two pages differ, and `trainer-facilities.json` names the facilities, `battle-cafe`, `battle-buffet` and `mauville-food-court` included.
- **The build fails** on a note no table holds, an unrecorded conflict, a battle without a number, and two teams of one battle that hold for the same fight.
- **Every table and team block** is a battle or is listed with its reason in the build report.
- **Excluded:** pret and za-textport values (other tickets), Stadium and Battle Revolution teams, and blocks that name no game or an unknown Pokémon, item or condition. Gaps are in `docs/limitations.md`.
- **Not done:** no build from live sources has run, so `manifests/` still need a fresh-source build before release. That build may name battles that `trainer-ids.json` lacks where a page has changed since the pages were saved.

Choices and audit: [report](../assets/022-trainers-bulbapedia-report.md).
