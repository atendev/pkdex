---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: [../assets/121-arceus-move-effects-report.md]
---

# Source Arceus effect magnitudes and secondary-effect chances from PKHeX's move table

## Question

[Fill Legends: Arceus move effects from Serebii and Bulbapedia](./121-arceus-move-effects.md) names the statuses a move causes but leaves the magnitudes (stat stages, drain and recoil fractions, heal amounts) and the secondary-effect chances as `no-source`, because the two web sources give sentences with no numbers. PKHeX's Legends: Arceus move table (`MoveInfo8a`) may hold some of them as `game-data`. What does it hold, which of the shipped markers can it fill, and does it agree with the sentences ticket 121 read? Fill what it supports and report the rest.

## Answer

PKHeX's Legends: Arceus move table holds no effect numbers, so no `no-source` marker is filled and the build does not change.

- At the pinned commit `cd20cbe`, `PKHeX.Core/Moves/MoveInfo8a.cs` holds only `PP` (already read) and `DummiedMoves`, a bit set of moves that cannot be used. All 16 files of `PKHeX.Core/Moves/` were read: none holds recoil, drain, heal, stat stage, ailment, chance or effect data. The Resources folder was checked by file listing only and holds no move table. C# outside `Moves/` was not searched, so this settles the move table, not every PKHeX file.
- There is no agreement to check against the sentences ticket 121 read. The stat stage, drain, recoil, heal and multihit magnitudes and every ailment chance stay `no-source`; the gaps row stays confirmed and now names ticket 132.
- Docs: ADR 0005 update (ticket 132), `docs/limitations.md` ("may hold" became "does not hold"), gaps row.

Surfaced: nothing new to build; the magnitudes need a source the user has not approved, or a manual fill.

Council: round 2 approved, claude 9, gemini 9 (gpt skipped, Copilot credits 18). Report: [the report](../assets/132-arceus-effect-magnitudes-pkhex-report.md).

Timing: wall 5m, active 5m, user 0s, wait 17s, blocked 0s | implement 3m, audit 1m (2 rounds) | tools 40 (4 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 119k | cost $1.21 sonnet-5-5 + $0.01 haiku-5-5
