---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/pkhex-wild-report.md, ../assets/pkhex-wild-decode-check.py]
---

# Decide what the PKHeX wild tables may ship as encounter data

## Question

[Read the PKHeX personal tables](./098-pkhex-personal-integration.md) was step 1 of the raw game data sources that [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) allows. Step 2 is the PKHeX `wild` tables, for the versions whose encounter coverage is `none` (Legends: Arceus, Brilliant Diamond, Shining Pearl, Scarlet, Violet, the two DLC groups, Legends: Z-A, Mega Dimension) and the `partial` Omega Ruby and Alpha Sapphire.

The [report](../assets/pkhex-wild-report.md) decodes the files at the pinned commit and checks them. They give species, form and levels for every game, and nothing else that every game shares: no rate in any file, a method only for Brilliant Diamond and Shining Pearl, a location name only for Scarlet and Violet (through PokeAPI's game indices), and no Scarlet, Violet or DLC split in the one Paldea file. The `Encounter` record requires `method`, `conditions` and `rate`, and a `LocationArea` needs a named location. Nothing ships without a design decision.

Which of these should pkdex do?

1. Widen the record: `rate` (and `method`, `conditions`) as `T | Missing`, so rate-less rows ship with `no-source` markers. Breaking per ADR 0003. Fills Scarlet and Violet (version split still open), Brilliant Diamond and Shining Pearl (no names), Omega Ruby and Alpha Sapphire.
2. Allow a location with no name, only a source number, for the games without names (Legends: Arceus, Brilliant Diamond, Shining Pearl, Z-A, Mega Dimension).
3. A species-level index per game (forme, min level, max level, no place, rate or method), with a new coverage state like "species and levels only".
4. Use the tables as a check on presence only. No record changes.
5. Ship nothing, and leave coverage as it is.

Also open: whether the C# static, gift and trade tables, which are source code and not files, may be parsed at the pin; and how to split the one Paldea file between Scarlet, Violet and the two DLCs, which it does not.

Nothing was merged, no source module or manifest entry was added, and no coverage entry changed.
