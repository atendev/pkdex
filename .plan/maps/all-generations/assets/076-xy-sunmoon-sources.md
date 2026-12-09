# 076 - X/Y and Sun/Moon item existence sources

Fetched: 2026-12-09 (UTC). Session wfs-all-generations-076-1-1796781600.

## Sources used

- PokeAPI item endpoints, `https://pokeapi.co/api/v2/item/<slug>`. Z-Crystal slugs need the `--bag` suffix (for example `kommonium-z--bag`); the bare slug returns 404. Blue/Red Orb slugs are `blue-orb` and `red-orb`. The `game_indices` values are per generation, not per game.
- PKHeX, `kwsch/PKHeX`, master HEAD `cd20cbed02fb817663cd52ee711418a5d4563a4c` (committed 2026-12-06T02:24:34Z). Files read: `PKHeX.Core/Items/ItemStorage6XY.cs`, `ItemStorage6AO.cs`, `ItemStorage7SM.cs`, `ItemStorage7USUM.cs`.
- Pokemon Showdown, `smogon/pokemon-showdown` master: `data/items.ts`, `data/mods/gen6/items.ts`, `data/mods/gen7/items.ts`.
- Bulbapedia (secondary, used as a cross-check): pages Altarianite, Blue Orb, Kommonium Z, Mega Stone, Z-Crystal, Primal Reversion.

## (a) Pokemon X/Y, not ORAS

Items: the 17 ORAS Mega Stones (swampertite, sceptilite, sablenite, altarianite, galladite, audinite, metagrossite, sharpedonite, slowbronite, steelixite, pidgeotite, glalitite, diancite, cameruptite, lopunnite, salamencite, beedrillite), plus blue-orb and red-orb.

- Mega Stones: CONFIRMED.
  - PKHeX `ItemStorage6XY` has no IDs 752-764 or 767-770. The IDs appear only in `ItemStorage6AO` under the comment `// OR/AS Additions`.
  - PokeAPI `game_indices` (gen VI) 752-764 and 767-770 match those PKHeX IDs.
  - Bulbapedia Mega Stone table tags each of the 17 as "OR AS".
  - PokeAPI has no x-y flavor text for any of the 17.
- Blue Orb / Red Orb: CONFIRMED for held-legal use, with one flavor-text contradiction.
  - PKHeX `ItemStorage6XY` has no IDs 534 or 535. `ItemStorage6AO` has them under `// OR/AS Additions`.
  - Bulbapedia Primal Reversion page: Primal Reversion is an ORAS mechanic. Its X and Y count is 0. Its Omega Ruby count is 17.
  - CONTRADICTED at the flavor-text level: PokeAPI lists x-y flavor text for both orbs. The gen III Key Item version (RS) is a different, earlier item.

Caveats for (a):
- PokeAPI lists sun-moon and ultra-sun-ultra-moon flavor texts for the Mega Stones. This does not touch the X/Y verdict, but it is not evidence that they exist in those games.
- PKHeX `ItemStorage7SM.cs` `General` list includes 534, 535, and 752-764 and 767-770. `ItemStorage7USUM.cs` uses `using static ItemStorage7SM`, so its `General` inherits them. These IDs are in the SM/USUM data tables but are not verified as obtainable there. I did not check whether 7SM's `GetAllHeld` spreads `General` (7USUM's does), so held-legal status in SM/USUM is unresolved.

## (b) Pokemon Sun/Moon, not Ultra Sun/Ultra Moon

Items: kommoniumz, lunaliumz, lycaniumz, mimikiumz, solganiumz, ultranecroziumz.

- CONFIRMED (silent for X/Y, not an issue here).
  - PokeAPI IDs 973-978 (`*-z--bag`), game_index 927-932. Flavor text lists only `ultra-sun-ultra-moon`. None has sun-moon or x-y flavor text.
  - PKHeX `ItemStorage7USUM.cs` `ZCrystalKey` includes 927-932 under the US/UM comment. `ItemStorage7SM.cs` has no 927-932 (its `General` tops out at 904-920 and 883-884).
  - Bulbapedia Kommonium Z: "Introduced in Generation VII", pocket "Z-Crystals (US UM)". The Z-Crystal page says the type-based Z-Crystals were introduced in Sun and Moon. The six Ultra Z-Crystals are not in that set.
  - Showdown `data/items.ts`: `gen: 7`, `isNonstandard: "Past"`. Showdown has no SM/USUM split, so it is silent on the version question.

## Data present vs obtainable

- "In the game's data": PKHeX IDs exist in the version's item table (`ItemStorage*`). This is what the PKHeX checks above measure.
- "Held-legal": needs `GetAllHeld` or the held-item legality tables. Not verified for SM.
- For the 17 Mega Stones and the two orbs, X/Y data contains no IDs. SM/USUM data contains them (see caveat above). The X/Y verdict does not depend on this.
