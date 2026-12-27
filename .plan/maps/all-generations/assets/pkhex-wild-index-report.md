# PKHeX wild level index integration report

Source: kwsch/PKHeX (GPL-3.0-or-later) at `cd20cbed02fb817663cd52ee711418a5d4563a4c`, the same pin as the personal tables, fetched 2026-12-10 with a blobless depth-1 `git fetch` into a clean directory and read as untrusted data. Branch `wayfinder/pkhex-wild-index`, stacked on `wayfinder/all-generations-master`. This is step 2 of the raw game data sources that [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) allows. It follows [the decode report](./pkhex-wild-report.md) and ticket 099.

## What ships

A new record, `WildLevel` (`version`, `forme`, `minLevel`, `maxLevel`, all `@source pkhex`), in `indexes/forme-wild-levels/{formeId}.json` and as `wildLevels` on the encounter block. It is separate from `Encounter` and `LocationArea`. Nothing else is shipped from the files: no rate, method, place, condition, slot kind, alpha flag or time and weather, because no file gives them for every game or the docs do not describe them exactly. `minLevel` is the lowest minimum and `maxLevel` the highest maximum over all of the forme's slots in the file.

Two new coverage states, in `EncounterCoverage` and `tables/encounter-coverage.json`:

- `species-and-levels`: the game has its own file.
- `species-and-levels-shared`: the file is shared by several games and does not say which. Used for Scarlet and Violet only.

The ordinary encounter lists of these games stay empty, so an empty list is not read as "none here".

## Per game

| Game | File | Areas | Slots | Pairs | Shipped | Left out (no forme in the map) | Left out (ambiguous) |
|---|---|---|---|---|---|---|---|
| Legends: Arceus | `encounter_la` | 1,738 | 7,132 | 259 | 228 | 31 | 0 |
| Brilliant Diamond | `encounter_bd` | 747 | 5,200 | 253 | 224 | 29 | 0 |
| Shining Pearl | `encounter_sp` | 747 | 5,199 | 254 | 225 | 29 | 0 |
| Scarlet and Violet | `encounter_wild_paldea` | 400 | 26,861 | 572 | 546 each | 26 | 0 |
| Legends: Z-A | `encounter_za` | 99 | 1,121 | 206 | 193 | 13 | 0 |
| Mega Dimension | `encounter_hyperspace_za` | 1 | 1,248 | 368 | 351 | 17 | 0 |

823 forme files in all. The left-out pairs are forms that pkdex holds as appearances or does not map: Unown letters (201), Burmy cloaks (412), Shellos and Gastrodon seas (422, 423), Vivillon patterns, Flabebe, Floette and Florges colours (664 to 671), Minior cores, Tatsugiri colours (978) and the Paldean and Z-A variants listed in the build report. A pair with several candidate formes takes the species' default forme; a pair with more than one non-default candidate would be left out as ambiguous (none today). Every shipped row is checked in the build: the forme exists, belongs to the species with that national number, is on the game's forme roster, and no forme is claimed by two pairs.

## Scarlet, Violet and the DLC games

The Paldea file is one list. It has no version or DLC split, and version exclusives appear in it both ways (Oranguru and Passimian have 17 slots each). Scarlet and Violet each get the same 546 rows under `species-and-levels-shared`, labelled in the type, the notes and the docs: a row does not say the forme is in this version. The Teal Mask and The Indigo Disk stay `none`, with a note that no DLC split exists in the file. Splitting by location number would be a guess.

## Left out

- The C# static, gift and trade tables (source code, not files). Not read.
- Grand Underground files for Brilliant Diamond and Shining Pearl: over 23,000 slots in 75 areas each, with nothing saying how they apply. Not read.
- Raid, outbreak and Pokemon GO files.
- Omega Ruby and Alpha Sapphire stay `partial` from PokeAPI. PokeAPI is not overridden, and no agreement table was produced.
- Location numbers and names, because the number-to-name join is not unambiguous for most games.

## Findings while decoding

- Legends: Arceus areas end with up to three zero bytes (area length a multiple of 4). The decode report's "no stray bytes" was wrong for this file. The loader accepts zero padding of 0 to 3 bytes there and fails on anything else.
- `hyperspace_za` is Mega Dimension by file name and PKHeX's own `SlotType9a.Hyperspace` constant. Nothing in the file says so. It is the one mapping that rests on a name.

## Checks

Decoding fails on a wrong tag, offsets that do not tile the file, a slot area that is not a whole number of slots, a species or level out of range, a minimum above a maximum, and (Brilliant Diamond, Shining Pearl) a set unused bit. The fetch checks the commit, the licence hash and each file's sha256 (recorded in `manifests/source-manifest.json`). Three coverage checks in `scripts/build/encounters.ts`: wild rows need a curated `species-and-levels*` state, a curated `species-and-levels*` state needs wild rows, and neither may have encounter rows.

## API break

`EncounterCoverage` gains two members, so an exhaustive `switch` over it stops compiling. `EncounterBlock.wildLevels` is optional and `Game.encounterCoverage.status` takes new values for eight games. The change to the data schema is additive (one new index directory). The CHANGELOG lists it under Breaking (API). The version is not bumped (0.1.11, Unreleased).

## Manifests

Only a trimmed PokeAPI cache exists in this checkout, so a full build cannot be reproduced. The fixture build was run before and after the change and its differences were applied to the committed manifests: the 823 new index files, the `NOTICE` and `LICENSE-DATA` hashes, the new entity counts, the `pkhexWild` source entry and the source manifest hash. The `games.json` and `manifest.json` hashes are not updated (they depend on full-build data), so the next full build refreshes them. `schema-fingerprint.json` was regenerated and also carries the Shadow move fields from the XD step, which it had not recorded.

## Open

- C# static, gift and trade tables, and a parser of C# at a pin, which ADR 0005 does not cover.
- Grand Underground.
- A species-level split of the Paldea file by version or DLC, which needs a source that has one.
- Cosmetic forms (the left-out pairs) as appearances.
- Omega Ruby and Alpha Sapphire agreement with PokeAPI.
