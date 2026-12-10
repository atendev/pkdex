---
type: task
blocked_by: []
claimed_by:
assets: [../assets/batch-b-orre-report.md, ../assets/source-checklist-2026-12-10.md]
---

# Read the Colosseum and XD web sources

## Question

Batch B of [the source checklist](../assets/source-checklist-2026-12-10.md). Do Almar's Guides' Colosseum and XD lists, Altissimo's Orre pages, Serebii's XD pages, and the Veekun and Smogon pages on the Shadow type hold up, may pkdex read them, and what do they fill?

## Answer

One source was added and three were used as cross-checks or for rule text.

- **Almar's Guides (B1).** Added as a `community-compiled` source ([ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-10-web-sources-for-colosseum-and-xd), [ADR 0006](../../../../docs/adr/0006-source-trust-tiers.md)). `robots.txt` allows the lists, and the terms forbid copying the site's design and text and are silent on reading it by program. The user decided to keep it, numbers only. It matches the game tables wherever it overlaps them. It fills item buy prices for Colosseum and XD, Colosseum base experience, base friendship and catch rate, and one Shadow Pokémon held item. 33 Colosseum conflict entries are recorded and the shipped value wins in each. `no-source` falls from 10,558 to 10,538 in the fixture build.
- **Altissimo (B2).** Cross-check only (GPL-3.0, no `robots.txt`). Its rosters agree with Almar's on 48 of 48 Colosseum rows and 72 of 83 XD rows. The Shadow Pokémon rosters have no place in the schema and are an open decision.
- **Serebii (B3).** Cross-check only. It adds nothing, and its Shadow Panic accuracy (100) disagrees with the game's table (60).
- **Veekun and Smogon (B4).** The rule text is recorded in [limitations](../../../../docs/limitations.md). The 37 Shadow type chart markers stay.

Details, counts and the open decisions are in [the report](../assets/batch-b-orre-report.md).
