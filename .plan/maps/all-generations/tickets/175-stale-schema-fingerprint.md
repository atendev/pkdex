---
type: task
blocked_by: []
claimed_by:
assets: [../assets/173-arceus-styles-moves-without-pkmn-entry-report.md, ../assets/175-stale-schema-fingerprint-report.md]
---

# Refresh the stale schema fingerprint

## Question

[Ship Legends: Arceus style values for the 24 moves with no `@pkmn` entry](./173-arceus-styles-moves-without-pkmn-entry.md) surfaced this. `release fingerprint --check` already fails on the master branch because the schema fingerprint is stale. Refresh it, and say what changed since it was last written.

## Answer

Regenerated `manifests/schema-fingerprint.json` with `bun run release fingerprint`; `--check` passes. Since 9d903dc wrote it, three schema changes had landed without it: Shadow Pokémon rosters (`Forme.shadowPokemon`, `ShadowPokemon`), the Z-A move fields (`duration`, `executionFrames`, `range`, `windUpFrames`, `MoveRange`), and Shadow Rush's Colosseum history (`ShadowMove.history`). `schemaVersion` stays 2. See the [report](../assets/175-stale-schema-fingerprint-report.md).

Timing: wall 2m, active 1m, user 0s, wait 51s, blocked 0s | setup 40s, audit 1m (1 round) | tools 24 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 89k | cost $0.49 sonnet-5-6 + $0.01 haiku-5-5
