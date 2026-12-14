---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: [../assets/121-arceus-move-effects-report.md]
---

# Source Arceus effect magnitudes and secondary-effect chances from PKHeX's move table

## Question

[Fill Legends: Arceus move effects from Serebii and Bulbapedia](./121-arceus-move-effects.md) names the statuses a move causes but leaves the magnitudes (stat stages, drain and recoil fractions, heal amounts) and the secondary-effect chances as `no-source`, because the two web sources give sentences with no numbers. PKHeX's Legends: Arceus move table (`MoveInfo8a`) may hold some of them as `game-data`. What does it hold, which of the shipped markers can it fill, and does it agree with the sentences ticket 121 read? Fill what it supports and report the rest.

## Handoff

Usage limit hit before any work began. Limit reset: 2026-12-14T09:30:00.000Z

- Branch: t3/arceus-effect-magnitudes, SHA 390fe09 (plus this handoff commit).
- Done: ticket claimed, wfm tag printed (`wfm-all-generations-132-1797223251`), runner skill loaded. Nothing else.
- Left, in order: read ticket and map Notes/Decisions; run context-check; implement (PKHeX move table only, no Bulbapedia requests, cached extracts allowed); council audit (round 0 so far); decision report to `.plan/maps/all-generations/assets/132-arceus-effect-magnitudes-pkhex.md-report.md`-style name (`<ticket-file>-report.md`); push, open PR against `wayfinder/all-generations-master`; Timing close; record resolution in ticket file only (leave map.md alone).
- Council open problems: none yet. Last audit round: 0.
- Read first: this ticket file, `.plan/README.md`, map.md (Notes, Decisions so far).
