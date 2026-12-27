---
type: research
blocked_by: []
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T23:05:47Z
assets: [020-random-battle-sets.md]
---

# Random-battle sets: what is plain and how big

## Question

Which parts of Showdown's random-battle sets are plain data, and how big are they compressed?

## Done when

- [x] Plain parts, coverage and size stated, with a ship or leave-out recommendation

## Answer

The JSON in `data/random-battles/` is plain data; the team generators beside it are code. `(decided in auto mode)` Facts and sizes: [findings](../assets/020-random-battle-sets.md).

- **Ship** the standard, factory, Little Cup, Free-For-All and Roster Ranch Rumble sets, plus CAP sets in the CAP folder: 27 files, about 340 KiB compressed.
- They are Showdown's choices, so they sit beside the tiers as dated files read weekly (ADR 0009). A level ships only where the file writes it.
- **Leave out** the invented modes (Halloween, Touhoumons, Limited Supply, ChatBats), as ticket 010 did for their tiers; the Draft Factory matchups, which are preset team pairs and not sets of a Pokémon; and all generator code.
- Coverage is Generations 1 to 9, Let's Go, BDSP and Champions. No sets exist for Legends: Arceus or Z-A. Standard sets give no item, EVs, IVs or nature.
