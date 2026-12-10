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

One web source was added after the user's decision, and two were refused or held.

- **Serebii, Arceus (C1).** Added as a `community-compiled`, `updates: manual` source after the user decided to keep it (no terms page, robots allows), with PKHeX's `MoveInfo8a.PP` for PP ([ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-10-serebii-and-pkhex-for-legends-arceus-moves-user-decision)). It fills `power` and `accuracy` of 174 of 177 Arceus moves and `pp` of all 177. Its 177 moves are exactly the roster, and its PP equals PKHeX's on 177 of 177. Spikes, Stealth Rock and Double Hit keep `no-source` power and accuracy (category conflicts, three entries in `exceptions/history-conflicts.json`). Drop items and the Strong and Agile values have no schema place and are open.
- **project-arceus (C2).** Held, not fetched: its own legal audit calls its tables unresolved. Flagged for the user.
- **dittobase (C3).** Not used: its terms forbid bots and scrapers. Only `robots.txt`, the terms and the privacy page were read. The dump gives all 97 Z-A Mega formes their base form's effort yield, and has no base experience.
- **Serebii, Z-A (C4).** Cross-check by hand. The page has cooldown and power only, so the rule that Z-A has no PP and no accuracy in play is in [limitations](../../../../docs/limitations.md). Power agrees with the dump on 334 of 337 moves and type on 337 of 337. Nothing is added.

Fixture build `no-source`: 10,538 before, 10,085 after.

Details, counts and the open decisions are in [the report](../assets/batch-c-report.md).
