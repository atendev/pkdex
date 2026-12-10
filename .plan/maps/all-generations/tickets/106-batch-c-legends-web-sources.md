---
type: task
blocked_by: []
claimed_by:
assets: [../assets/batch-c-report.md, ../assets/source-checklist-2026-12-10.md]
---

# Read the Legends: Arceus and Z-A web sources

## Question

Batch C of [the source checklist](../assets/source-checklist-2026-12-10.md). Do Serebii's Legends: Arceus pages, project-arceus, dittobase's Z-A Mega and Ogerpon Tera pages and Serebii's Z-A pages hold up, may pkdex read them, and what do they fill?

## Answer

No web source was added. Three need a decision from the user.

- **Serebii, Arceus (C1).** Readable and accurate where it can be checked, and not added. It has no terms page and a copyright line, and [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-10-web-sources-for-legends-arceus-and-z-a-batch-c) lists Serebii as read by hand only. The attack list holds exactly the 177 moves of the Arceus roster, and its PP equals PKHeX's Arceus PP table on 177 of 177. It would fill 531 `no-source` values (power, accuracy, PP). Drop items and the Strong and Agile values have no schema place.
- **project-arceus (C2).** Held, not fetched: its own legal audit calls its tables unresolved. Flagged for the user.
- **dittobase (C3).** Not used: its terms forbid bots and scrapers. Only `robots.txt`, the terms and the privacy page were read. The dump gives all 97 Z-A Mega formes their base form's effort yield, and has no base experience.
- **Serebii, Z-A (C4).** Cross-check by hand. The page has cooldown and power only, so the rule that Z-A has no PP and no accuracy in play is in [limitations](../../../../docs/limitations.md). Power agrees with the dump on 334 of 337 moves and type on 337 of 337. Nothing is added.

Details, counts and the open decisions are in [the report](../assets/batch-c-report.md).
