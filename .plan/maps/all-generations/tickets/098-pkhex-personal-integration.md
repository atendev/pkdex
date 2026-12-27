---
type: task
blocked_by: []
claimed_by:
assets: [../assets/pkhex-personal-report.md]
---

# Read the PKHeX personal tables for the per-game values

## Question

[Write the final gap report](./014-final-gap-report.md) lists `no-source` values for Let's Go, Legends: Arceus and older groups that PokeAPI and `@pkmn` do not give per game. kwsch/PKHeX holds the games' own personal tables. The user decided on 2026-12-09 that raw game data is a value source as numbers and ids only ([ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md)). Can the build read the tables, and what does it close?

This overrides the "checks only" line of [Decide source authority for historical values](./004-source-authority-and-conflicts.md) for raw game data. That ticket still governs conflicts.

## Answer

Yes. The build reads 22 tables at a pinned commit, keeps a numbers-only extract in the source cache, and fills the groups where no other source has a value. The table is the game's own value, so a disagreement is an error unless `exceptions/history-conflicts.json` records it, and the table wins. The numbers, the licence finding, the mapping and what stays open are in [the integration report](../assets/pkhex-personal-report.md).

- PKHeX is GPL-3.0-or-later. No code or file is redistributed, and the build fails if the pinned commit or the licence hash changes.
- The build report's `no-source` count falls from 12,055 to 10,902.
- Types and base stats agree with the other sources. There are 736 new conflict entries, mostly Scarlet and Violet friendship and base experience against PokeAPI's snapshot.
- No text is read or shipped.

Excluded: Generation 1 and 2 effort yield (no field), Generation 2 friendship, Generation 5 height (rounded), the Z-A groups (za-textport), and the mechanic states of Let's Go and Legends: Arceus, which no table row proves.

PKHeX `wild`, Pokemon-XD-Code and the pret disassemblies follow as separate tickets.
