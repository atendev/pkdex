---
type: task
blocked_by: []
assets: [033-description-page-gaps-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T14:01:00Z
---

# Read the description pages the parser cannot read

## Question

Widen the Bulbapedia description parser for the pages it cannot read (some Mega Stones, Leaf Letters, Dragon Cheer, Solid Rock). See [the report](../assets/003-descriptions-report.md).

Implements: [How descriptions ship](../../restore-omitted-data/tickets/008-description-records.md). Do not reopen it.

## Done when

- [x] Those records carry `flavorText`, or `docs/limitations.md` still lists them with the reason.
- [x] Tests, type check and `bun run docs:check` pass

## Answer

(decided in auto mode) The seven pages the parser could not read are now read and listed in `tables/description-pages.json`: Ampharosite, Raichunite X and Y, Scolipite, Scraftinite, Dragon Cheer and Leaf Letter (both records). The wiki nests one entry inside another on the first six, so the parser cuts the nested entry from the outer one. Leaf Letter takes a new `word` key that picks Pikachu or Eevee. Solid Rock needed no change.

The records carry `flavorText` from the next fresh-source build, which also writes `manifests/` and the gap counts. Excluded: hand-editing the generated gap table. See the [report](../assets/033-description-page-gaps-report.md).
