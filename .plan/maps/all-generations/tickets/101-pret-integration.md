---
type: task
blocked_by: []
claimed_by:
assets: [../assets/pret-report.md]
---

# Read the pret disassemblies for Generations 1 to 3

## Question

[Read the Pokemon-XD-Code tables for Pokémon XD](./100-xd-code-integration.md) was step 3 of the raw game data sources that [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) allows. Step 4 is five pret disassemblies (pokered, pokegold, pokecrystal, pokeemerald, pokefirered). Can the build read their base data as numbers, fill what no other source holds, and report where they differ from PKHeX, PokeAPI and `@pkmn`?

## Answer

Yes. The build reads the five repositories at pinned commits, keeps a numbers-only extract in the source cache, and checks every value pret shares with PKHeX and PokeAPI. The pins, the licence finding, the mapping and the numbers are in [the integration report](../assets/pret-report.md).

- None of the five has a licence file and no README names a term. Only numeric facts are read, no pret code or file is redistributed, and the build fails if a pinned commit or a README hash changes.
- pret fills two things. Base friendship for Gold, Silver and Crystal (the engine constant 70) adds 360 history overlays. Wild held items for the same three games, with the engine's chances (23%, 2% and 25%), add 70 rows per game, and the three games change from `not-in-sources` to `present` in `tables/held-item-coverage.json`.
- pret agrees with PKHeX on all 24,976 values the tables share, and with PokeAPI on every Generation 3 held-item row. No conflict entry is added.
- The build report's `no-source` count stays at 10,586: the filled values were snapshot values or coverage entries, not `no-source` markers.
- A sample against `@pkmn` finds 98% to 99% agreement on moves and Generation 2 learnsets. The differences are encoding conventions and later-generation data, and nothing is applied from it.

Left open: moves, learnsets, evolutions and encounters are in the repositories and are not read. Deoxys's other formes in Emerald and FireRed, Generation 1 held items and friendship (not in pokered), and Berserk Gene (no pkdex item) stay as they were.
