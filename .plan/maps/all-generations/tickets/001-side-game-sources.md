---
type: research
blocked_by: []
claimed_by:
assets: [assets/001-side-game-sources.md]
---

# Find sources for side game values

## Question

For Let's Go, Brilliant Diamond/Shining Pearl, Legends: Arceus, Legends: Z-A, Mega Dimension, Champions, Colosseum and XD: which source supplies types, base stats, abilities, moves, items, presence, learnsets and evolutions for each? Cover `@pkmn/mods`, `@pkmn/sim`, PokeAPI and what pkdex already ships. Say which dependencies each option adds, what they cost in version compatibility, and what no source supplies.

Start from [research-sources.md](../assets/research-sources.md).

## Answer

Findings: [side game sources](../assets/001-side-game-sources.md).

- PokeAPI, already shipped, covers learnsets, dexes, machines and tagged evolutions. It has no per-game types, stats or abilities for side games.
- `@pkmn/mods` adds Let's Go and Champions. `@pkmn/sim` adds BDSP and Legends: Arceus.
- Z-A and Mega Dimension have a mod only in upstream Showdown (`gen9legends`): presence, learnsets, three mega stats. Using it needs a decision on a new source.
- Colosseum and XD use Gen 3 values. No source supplies species presence.
- Version 0.10.15 stays inside the current range and matches 0.11.0 side game data. It moves `@pkmn/types` 4 to 5. The upgrade is untested.
- Take presence from mod `FormatsData` entries and learnsets, not a merged `Dex.mod` view. Two rules need `init()` code.
- `@pkmn` Champions trails upstream and PokeAPI's roster.
- Unsupplied: Legends: Arceus and Z-A move values, among other gaps listed in the findings.
