---
type: task
blocked_by: []
claimed_by:
assets: [../assets/xd-code-report.md]
---

# Read the Pokemon-XD-Code tables for Pokémon XD

## Question

[Read the PKHeX personal tables for the per-game values](./098-pkhex-personal-integration.md) was step 1 of the raw game data sources that [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) allows. Step 3 is PekanMmd/Pokemon-XD-Code, for Pokémon Colosseum and XD. [Write the final gap report](./014-final-gap-report.md) lists 18 Shadow moves with `no-source` values (area 2) and the XD species and item fields no source supplies (areas 5, 6 and 10). Can the build read the repository's tables, and what does it close?

## Answer

Yes, for XD. The build reads two checked-in JSON exports at a pinned commit (`ecb439a`), keeps a numbers-only extract in the source cache, and fills the `xd` group. The table is XD's own value, so it wins over PokeAPI and `@pkmn` for XD, and each disagreement is an entry in `exceptions/history-conflicts.json`. The numbers, the licence finding, the mapping and what stays open are in [the integration report](../assets/xd-code-report.md).

- The repository is GPL-2.0 (plain GPLv2 text, no copyright line, no per-file notice). No code or file is redistributed, no name or description is read, and the build fails if the pinned commit or the licence hash changes.
- The 18 Shadow moves get number, PP and flags, and the effect fields for 13 of them. The build report's `no-source` count falls from 10,902 to 10,586.
- XD species types, base stats, abilities, gender ratio and growth rate agree with the existing values. Friendship, catch rate and base experience add history overlays.
- There are 37 new conflict entries, all moves: 34 accuracies where PokeAPI gives none, Shadow Panic's accuracy, Endure's priority and Spit Up's power. Shadow Rush's power agrees (55).
- Colosseum has no numbers in the repository, so no XD value is applied to it.

Left open: the Shadow type chart, five Shadow moves' effect fields, Waterfall's flinch in XD, and XD egg groups, hatch cycles, height, weight and item prices.

The pret disassemblies follow as a separate ticket.
