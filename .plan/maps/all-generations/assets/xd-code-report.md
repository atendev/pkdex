# Pokemon-XD-Code integration report

Source: PekanMmd/Pokemon-XD-Code, commit `ecb439a6a625be5a977d9cf43fd595e9ea798a06` (`Fix 21 wrong table constants and three PAL record layouts`, 2026-10-30). Fetched 2026-12-09 with a blobless depth-1 `git fetch` into a clean directory and read as untrusted data. Branch `wayfinder/xd-code`, stacked on `wayfinder/pkhex-wild`.

## Licence

`LICENSE` at the repository root is plain GNU GPL version 2 text, sha256 `c03cea027b4b40e4402fabd08557736727ec3d5bc54ad64ab6472de432198cad`, matching GitHub's `GPL-2.0` metadata. The text carries no copyright line. The Swift sources carry only a "Created by StarsMmd" header and no per-file licence notice, and the README names no extra terms for the JSON folder. No surprise.

The two JSON files read are checked-in outputs of the repository's own tool (`JSON/XD/Moves raw.json`, `JSON/XD/Pokemon Stats raw.json`), not hand-written. They hold names, move descriptions and category strings next to the numbers. The extractor keeps only integers and flags: it never reads `name`, `description` or `moveAnimation`, and it fails on any row whose key set is not the one it was written for, so a new text column cannot slip in. The cache and the committed fixture hold numbers only (the fixture is 8 KB gzipped). The build fails if the commit or the licence hash differs from the pin.

pkdex takes numeric facts from game tables. No Pokemon-XD-Code code and no file of it is copied, shipped or kept. `NOTICE` and `LICENSE-DATA` carry the notice and the GPL-2.0 text. The treatment is in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) and is not legal advice.

## What the source holds

| File | Rows | What pkdex reads |
|---|---|---|
| `JSON/XD/Moves raw.json` | 375 | priority, PP, type, target, accuracy, effect accuracy, power, effect number, category, and the contact, protect, magic coat, snatch, mirror move, King's Rock, sound and HM flags. |
| `JSON/XD/Pokemon Stats raw.json` | 415 | base stats, two types, two abilities, catch rate, base experience, base happiness, gender ratio, level-up (growth) rate. |

Not read: `Original Moves.json`, `Original Pokemon.json`, `Items.json`, `Move Effects.json`, `Move Categories.json`, `Room IDs.json` and the rest of `JSON/XD` (name lists, ids and effect names, no numbers pkdex uses). `JSON/PBR` is Battle Revolution, a game pkdex has no group for. `JSON/Colosseum` holds only name and id lists (move effects, categories, room ids, a song list) and no move or species numbers.

Facts about the encoding, each checked against the other sources before use:

- The species table is in Generation 3's internal order after row 251, not national order. Rows 1 to 251 sit at their national number. The 386 species are matched to their rows by name once (`tables/xd-code-formes.json`), and the build check holds rows 1 to 251 to their national number.
- Ability numbers are the game's own: Air Lock is 77, after the unused Cacophony at 76 (`tables/xd-code-abilities.json`). PKHeX's Generation 3 numbers differ by one and are not interchangeable.
- Priority is an unsigned byte (250 is -6). Power 0 and 1 mean no fixed power. Accuracy 0 means the move never misses. The type byte of every Shadow move is 0 and its class byte is not a damage class pkdex reads, so a Shadow move keeps PokeAPI's type and category.
- All 18 Shadow moves are in the table (rows 356 to 373). Colosseum lists only Shadow Rush, and no Colosseum file holds its numbers.
- There is no Shadow type chart in the tables.

## Mapping

Three committed id maps, each with a build check (`xdcode:forme-map`, `xdcode:move-map`, run in the `xd-code-check` step):

- `tables/xd-code-formes.json`: 386 default formes to species rows. Every row of the table is read or listed unread, once.
- `tables/xd-code-moves.json`: the 354 ordinary moves of Generations 1 to 3 (row = move number, checked against `num`) and the 18 Shadow moves. Rows 0, 355 and 374 are listed unread.
- `tables/xd-code-abilities.json`: the game's ability numbers to ability ids. A number a read row holds with no id fails the check.

Effect numbers read for the Shadow moves: 0, 4, 5, 6, 49, 59, 106. Each is shared with ordinary moves, and the check holds the reading to what `@pkmn` gives each of those moves in Generation 3. Waterfall is the one exception (see Left open). Effect numbers 48, 214, 215, 216 and 217 are not read: 48 is shared with Struggle, whose `@pkmn` entry has no recoil, and the others are used by no ordinary move.

## Field mapping

For the `xd` group only. The table is used for the game it describes and never for Colosseum.

| Field | Source | Result |
|---|---|---|
| species and forme: types, base stats, abilities | species table | Agree with the existing values in every row. No overlay change and no conflict. |
| species: catch rate | species table | 2 new history overlays where Generation 3's value differs from the snapshot. |
| species: base friendship | species table | 215 new history overlays (the snapshot's current value differs from the game's). |
| forme: base experience | species table | 377 new history overlays. |
| species: gender ratio, growth rate | species table | Agree with the existing values. |
| Shadow move: `num`, `pp`, `flags` | move table | Filled at the top level and in `moveSnapshots`, for all 18. |
| Shadow move: power, accuracy, priority | move table | Wins over PokeAPI. Four accuracies disagree. |
| Shadow move: `critRatio`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit`, `ohko` | effect number | Filled for the 13 moves whose effect number is read. The other 5 keep `no-source`. |
| ordinary move: power, accuracy, priority, PP | move table | History for `xd`: 5 more moves carry an `xd` overlay. 37 disagreements are recorded below. |

Flags: the table has contact, protect, magic coat (`reflectable`), snatch, mirror move and sound. It has no field for the others, so a Shadow move's `flags` hold only those six.

## Before and after (build report `missing`)

`no-source` falls from 10,902 (branch point `beb0316`) to 10,586: **-316**. `did-not-exist` and `none-in-this-game` are unchanged.

| Field | Before | After |
|---|---|---|
| `move.num`, `move.pp`, `move.flags` (18 Shadow moves) | 18 each | 0 |
| `move.critRatio`, `ailments`, `drain`, `heal`, `multihit`, `ohko`, `recoil`, `statChanges` | 18 each | 5 each |
| the same 11 fields in `moveSnapshots` | 18 each | as above |

Total: 22 field rows change, -316 values (3 x 18 x 2 + 8 x 13 x 2). XD `species.eggGroups` stays at 386: the table holds no egg groups.

## Disagreements and handling

No species or forme disagreement: every type, base stat, ability, gender ratio and growth rate in the table equals what PKHeX, `@pkmn` or PokeAPI already give for XD. The 37 conflicts are all moves in `xd`, each an entry in `exceptions/history-conflicts.json` citing the table, commit, file and row, with the table winning (ADR 0005):

| Kind | Count | Table | Other source |
|---|---|---|---|
| accuracy, ordinary moves | 31 | 100 (Nature Power 95) | PokeAPI gives `always` (no accuracy) |
| accuracy, Shadow Hold, Shadow Shed, Shadow Sky | 3 | 80, 100, 100 | PokeAPI gives `always` |
| accuracy, Shadow Panic | 1 | 60 | PokeAPI gives 90 |
| priority, Endure | 1 | 3 | 4 |
| power, Spit Up | 1 | 100 | none |

The 31: Assist, Block, Camouflage, Charge, Conversion 2, Follow Me, Grudge, Helping Hand, Imprison, Ingrain, Magic Coat, Mean Look, Memento, Mimic, Mud Sport, Nature Power, Nightmare, Pain Split, Recycle, Refresh, Role Play, Skill Swap, Slack Off, Snatch, Soft-Boiled, Spider Web, Tail Glow, Vital Throw, Water Sport, Wish and Yawn.

Shadow Rush power: the table holds 55, PokeAPI holds 55. They agree, so no conflict entry. Its PP is 5 and its accuracy 100, which fill the markers. The `shadow-rush`/`xd` fact in `tests/golden/history-facts.json` now reads PP 5, and Shadow Sky's accuracy reads 100.

Five facts were added to `tests/golden/history-facts.json` (Pikachu Defense 30, Bulbasaur friendship 70, Endure priority 3, Spit Up power 100, Mean Look accuracy 100, all in `xd`).

## What ships

- `scripts/history/xdCodeSource.ts` (pin, strict numeric extractor, fetch and cache), `scripts/history/xdCode.ts` (loader, effect reading, the two checks), the three id maps, fixture `tests/fixtures/pipeline/xdcode.json.gz`, 26 tests in `tests/history/xdCode.test.ts` and 2 in `tests/build/shadow.test.ts`.
- `Move.num`, `pp` and `flags` on `ShadowMove` widen from a marker to `number | Missing` and `string[] | Missing` (the API report is regenerated). The type for XD-supplied fields is the same one the other sources use.
- `manifests/source-manifest.json` has an `xdCode` entry (commit, licence sha256, file hashes). `NOTICE`, `LICENSE-DATA`, the ADR 0005 licence row, `docs/limitations.md`, `docs/maintaining.md` and the README are updated.

## Left open

- Colosseum: no move or species number exists in the repository, so Shadow Rush in Colosseum stays at PokeAPI's values with `no-source` markers for PP and `num`. No XD value is applied to it.
- Shadow type chart (`type.damageTaken` for `shadow`, 37 `no-source` values): not in the tables.
- Shadow End, Shadow Sky, Shadow Mist, Shadow Shed and Shadow Half: effect numbers (48, 215, 214, 216, 217) with no ordinary move to check a reading against. Their effect fields stay `no-source`. A reading from the repository's `Move Effects.json` names could settle them, but names are text and are not read.
- Waterfall: the table gives it effect 0 and effect chance 0, and `@pkmn` gives it a 20% flinch in Generations 2 to 4. The build does not overlay ordinary moves' effects from the table, so the flinch stays as `@pkmn` gives it, and the check lists `waterfall` in `EFFECT_CHECK_EXCEPTIONS`. Whether the flinch is real in XD is a question for a second source (pret does not cover XD).
- XD egg groups, hatch cycles, height, weight and item prices have no source (areas 5, 6 and 10 of the final gap report). `species.eggGroups` for XD and Colosseum stays 386 each.
- Move flags the table has no field for (Metronome, Mimic, Sleep Talk and the rest).
- XD move presence (`xd.moves`, 935 `unknown`) and species presence still come from rosters. A table row is padding or data in every row and never decides presence.

## For the pret step

- The pattern is the same: a pin and licence hash constant, a strict numeric extractor that fails on an unfamiliar key set, a cache entry under its own group, a loader class with committed id maps, a `check*` that runs after the transform, a fixture cut by `scripts/trim-fixtures.ts`, and a `SourceManifest` entry. The new module is `scripts/history/xdCodeSource.ts`.
- A raw table's byte layout is its own: check the order of the rows (XD's species rows are not national) and whether the byte is signed or unsigned (priority) before trusting a comparison. Roughly 100 false stat mismatches here came from joining by national number.
- Run `bun run golden --write --fixtures --allow-shrink` (the fixture build is smaller than the committed manifest), and restore every fixture that `bun run fixtures:trim` rewrites for sources you did not touch (the PokeAPI ones change with the cache).
- The source manifest's `fetched` date is taken from the cache file time. Set it to the date of the fetch before committing, and recompute `sourceManifest.sha256` in `manifests/build-manifest.json` (sha256 of the file text) if you change it by hand.
- `bun run generate` needs a built `data/` directory and fails without one. It is not part of this check.
- pret has no licence file. Its ticket should stop at the licence check as ADR 0005 says.
