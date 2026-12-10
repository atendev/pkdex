---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/pkhex-wild-report.md, ../assets/pkhex-wild-decode-check.py, ../assets/pkhex-wild-index-report.md]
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

## Answer

2026-12-09: option 3. pkdex ships a species-level index per game (forme, lowest level, highest level) with a new coverage state, and nothing else from the files. The build, the type, the schema and the docs are in [the integration report](../assets/pkhex-wild-index-report.md).

- Why option 3: no file gives a rate, and only two give a method, so widening `Encounter` (option 1) would ship mostly `no-source` rows, and a nameless location (option 2) has nothing to join. An index with its own record and coverage state says what the files hold and nothing more.
- A separate `WildLevel` record and the states `species-and-levels` (Legends: Arceus, Brilliant Diamond, Shining Pearl, Legends: Z-A, Mega Dimension) and `species-and-levels-shared` (Scarlet and Violet). The encounter lists of those games stay empty.
- The Paldea file has no version or DLC split. Scarlet and Violet share the same rows under the shared state, and The Teal Mask and The Indigo Disk stay `none`.
- Excluded: the C# static, gift and trade tables, Grand Underground, any location number or name, slot kinds and flags, and any override of PokeAPI (Omega Ruby and Alpha Sapphire stay `partial`). The pairs pkdex cannot map are left out and counted.
