# Maintaining pkdex

Release operations for the maintainer. Contributors need [CONTRIBUTING.md](../CONTRIBUTING.md).

## Releases

`release.yml` is the only release path. It runs on a weekly schedule and by hand. It builds from fresh sources, tests, packs, smoke-tests the tarball, then a separate job that runs none of the build's code pushes the release commit and tag and creates a **draft** GitHub Release. Nothing reaches npm yet. Check the draft's notes and files on GitHub and click **Publish release**: that runs `release.yml` again, which publishes the attached tarball to npm without building anything.

While a draft waits, a new run stops before it pushes, and a scheduled one opens an issue. To reject a draft, delete the release and its tag, and revert the release commit on `main`.

Before the release commit, the build job regenerates the data-derived doc regions and fails if a second run changes them. It then runs `bun run release artifacts`, which compiles, packs the tarball with the packed README's relative links pointed at the release tag, zips `data/` and writes the zip's SHA-256 file. The smoke test fails if the packed README keeps a relative link or is over 60,000 bytes, if one of its `ts` blocks throws, or if the tarball's entries are not the expected ones.

`ci.yml` runs the same `bun run release artifacts` on every push and pull request and uploads `preview-tarball` and `preview-data`, which preview a schema change before it is released. Their data comes from `bun run build:fixtures`, the trimmed test fixtures with no network, so file shapes are real while learnsets, encounters and sprites are partial. The preview's client compiles from the committed `src/generated/` (`--keep-generated`). Both are kept for 14 days. Never publish them.

Inputs of a manual run:

| Input | Values | Use |
|---|---|---|
| `bump` | `auto`, `patch`, `minor`, `major` | `auto` picks the bump from the change report. `major` is accepted only from this input. |
| `force` | true or false | Skips the scheduled check and the PokeAPI GraphQL lag check. |
| `baseline` | a `v*` tag | Overrides the release the build compares against. By default it is the highest semver tag whose commit holds a build manifest. |

In 0.x, a breaking change bumps the minor and everything else bumps the patch. A run whose data hashes all equal the baseline's ends with no release.

A half-finished release is safe to finish. Every publish step skips when its result already exists (tag, GitHub Release or npm version), so "Re-run failed jobs" completes it from the same bytes. If `main` moved after the build, the atomic push fails and you re-run the whole workflow.

## npm trusted publishing

Publishing uses npm trusted publishing (OIDC) from `release.yml`, pinned to the `release` GitHub Environment. No long-lived npm token exists.

While the repository is private, a release carries no npm provenance and no attestation of the data zip. npm generates provenance only for a public repository, and GitHub attests a private one only on Enterprise Cloud. Both start on their own once the repository is public.

`scripts/wizard.sh` walks through the steps below. The package must exist on npm before a trusted publisher can be registered, so the first release is a bootstrap:

1. Publish a placeholder `0.2.0-bootstrap.0` from `main` with `npm publish --tag bootstrap` and 2FA. Run `npm deprecate` on it ("placeholder, use 0.2.0 or later"). Never tag it in git.
2. Register `release.yml` and the `release` environment as the trusted publisher on npm, and turn off token publishing in the package settings.
3. **Within 2 days**, run `release.yml` with `bump=minor`. Under `auto` the version would go from 0.1.11 to 0.1.12. Publish the draft it creates within the same 2 days: npm expires a trusted-publisher configuration that has no successful publish in that time.
4. If that run cannot succeed in time, delete the expired configuration and register it again.

If the npm step fails, the GitHub Release is public without the npm version until "Re-run failed jobs" on that run finishes the publish.

## The weekly schedule

GitHub disables a public repo's scheduled workflows after 60 days with no activity. There are no keep-alive commits. To turn the schedule back on, open the Actions tab, pick `release.yml`, and use the "Enable workflow" button.

## GraphQL lag and release issues

PokeAPI's GraphQL can trail its REST API. The fetch stage compares the REST list count with the GraphQL aggregate count for pokemon, pokemon species, move, item, version group and location area. A mismatch ends the run as skipped ("PokeAPI GraphQL behind REST"), not failed, and the next scheduled run retries.

The workflow opens an issue after three skipped scheduled runs in a row, and after any failed scheduled run. Close the issue once a run publishes. Use `force` to publish through a lag you have judged harmless. Equal counts are a proxy for no lag, not proof.

## Bad releases

- Fix forward with a new patch, or a minor if the fix is breaking. Then run `npm deprecate pkdex@<bad> "<message naming the fix>"`.
- With no fix ready, run `npm dist-tag add pkdex@<last-good> latest` to move `latest` back.
- Never run `npm unpublish`. jsDelivr keeps serving cached files for a year and npm blocks reusing the version.
- Leave the GitHub Release up and add a warning to its body.

## The Legends: Z-A dump

`scripts/history/zaTextportSource.ts` reads five files from projectpokemon/za-textport at a pinned commit (`ZA_TEXTPORT_COMMIT`) with a blobless depth-1 `git fetch`, and keeps a numbers-only extract in the source cache (`zatextport/`). `manifests/source-manifest.json` records the commit and the sha256 of each file read and of the repository `LICENSE`. A cached or fetched extract whose commit or licence hash differs from the pin fails the build.

To move the pin:

1. Check that `LICENSE` is still MIT and covers the files, then set the new `ZA_TEXTPORT_COMMIT` and `ZA_TEXTPORT_LICENSE_SHA256`.
2. Run a build with `--refresh zatextport`. A new row, a changed id or a value outside its range fails with the file and index.
3. Fix `tables/za-textport-formes.json` if the build reports an unmapped roster forme or a map entry the dump no longer has. The table maps a pkdex forme to the dump's national number and form index.
4. Resolve each new disagreement with another source: either fix the data or add an entry to `exceptions/history-conflicts.json`. Update `tests/golden/*` with `bun run golden --write`, then `bun run fixtures:trim` for `tests/fixtures/pipeline/zatextport.json.gz`.

`Raw/waza_param_array.json` is the fifth file. The extract keeps seven numbers per usable move and variant: cooldown, duration, wind-up, execution and the three range cells (ticket 135).

`Raw/item_data.json` is the fourth file. The extract keeps four numbers per row: the item number, the buy price, the Mega Shard price and the TM index. `tables/za-textport-items.json` maps each priced or TM row to a pkdex item id (the item names of the dump's `English/items.txt` were the join key when the table was written, and are not kept) or lists it unmapped. The build fails (`za-textport:item-map`) on a priced or TM row that is neither mapped nor listed, on a double mapping and on a mapped item that does not exist. The Mega Shard price is another currency and is never read as a price. An item the table prices 0 is not sold.

No text of the dump is read or shipped. Do not add a file of the dump's `English/` folder to the extract.

## The PKHeX personal tables

`scripts/history/pkhexSource.ts` fetches the 22 `personal_*` files of kwsch/PKHeX (and C# files for numbers, among them `ItemStorage8LA.cs`, the Legends: Arceus bag lists, joined to items by `tables/pkhex-arceus-items.json`, `MoveInfo8a.cs`, the Legends: Arceus PP table, and `IGanbaru.cs`, the effort level multipliers, IV thresholds and highest level that cross-check `effort-levels.json`) at a pinned commit (`PKHEX_COMMIT`) with a blobless depth-1 `git fetch`, decodes them and keeps a numbers-only extract in the source cache (`pkhex/`). `manifests/source-manifest.json` records the commit and the sha256 of each file read and of the repository `LICENSE`. A cached or fetched extract whose commit or licence hash differs from the pin fails the build.

To move the pin:

1. Check that `LICENSE` is still GPL-3.0 and that no file of the tables carries other terms, then set the new `PKHEX_COMMIT` and `PKHEX_LICENSE_SHA256`.
2. Run a build with `--refresh pkhex`. A table with a changed length, a code out of range or a forme list past its end fails with the game and row. If a layout changed, read the offsets from the new `PersonalInfo*.cs` and update `LAYOUTS`. Do not copy the code.
3. Fix `tables/pkhex-formes.json` if the build reports a roster forme that is neither mapped nor listed, or a map entry no table has a row for. Add a game's new ability numbers to `tables/pkhex-abilities.json`: the numbers are the game's, not PokeAPI's, from 299 on.
4. Resolve each new disagreement with another source: either fix the data or add an entry to `exceptions/history-conflicts.json`, citing the table, commit, file and row. Update `tests/golden/*` with `bun run golden --write`, then `bun run fixtures:trim` for `tests/fixtures/pipeline/pkhex.json.gz`.

No file of PKHeX is copied or shipped, and no text is read. The tables are numbers; do not add a text resource.

## The PKHeX wild files

`scripts/history/pkhexWildSource.ts` fetches six `encounter_*.pkl` files of kwsch/PKHeX at the same pinned commit as the personal tables (`PKHEX_COMMIT`): `encounter_la`, `encounter_bd`, `encounter_sp`, `encounter_wild_paldea`, `encounter_za` and `encounter_hyperspace_za` under `legality/wild`. It decodes them and keeps a numbers-only extract in the source cache (`pkhexwild/`): one `[species, form, minLevel, maxLevel]` row per pair, with the lowest minimum and the highest maximum over its slots. `manifests/source-manifest.json` has a `pkhexWild` entry with the commit and the sha256 of each file read and of `LICENSE`. A cached or fetched extract whose commit or licence hash differs from the pin fails the build.

`scripts/history/pkhexWild.ts` maps each pair to a forme (`tables/pkhex-formes.json`, and `tables/za-textport-formes.json` for the two Z-A files) and builds the `indexes/forme-wild-levels/{formeId}.json` rows. The build fails (`pkhexwild:rows`) on a mapped forme that is not on its version group's roster, a species number that does not match, a forme that does not exist, or a file with no mapped pair. Pairs the map has no forme for are left out, and the build report counts them per file (`pkhexwild:left-out`).

To move the pin, move it for the personal tables too (steps in the previous section), then run a build with `--refresh pkhexwild`. A container that no longer tiles the file, a level out of 1 to 100, a minimum above its maximum, a species out of range or a stray byte fails with the game and area. If a layout changed, read the offsets from the new `EncounterArea*.cs` and `BinLinkerAccessor*.cs` and update `LAYOUTS`. Do not copy the code. Update `tests/golden/*` with `bun run golden --write --fixtures --allow-shrink`, then `bun run fixtures:trim` for `tests/fixtures/pipeline/pkhexwild.json.gz`.

The coverage state of a game is curated in `tables/encounter-coverage.json`. A game with wild level rows takes one of two forms, and the build fails for anything else (`encounter-coverage`):

- No encounter rows: curated `species-and-levels` (its own file) or `species-and-levels-shared`. The build fails when such a game has no wild level rows, or when it gains encounter rows. If it gains them, curate it `present` or `partial` with the key below.
- Encounter rows and wild level rows (ticket 111): curated `present` or `partial` (the status describes the encounter rows) with `"wildLevels": "own"` or `"shared"` and a note that cites the wild file. The build fails when `wildLevels` is set and the game has no wild level rows or no encounter rows, when it has no note, or when a `present` or `partial` game has wild level rows and no `wildLevels` key. The game's `encounterCoverage` then carries `wildLevels`, and the encounter block carries `wildLevels` rows beside its encounters. The two lists are never merged and never checked against each other by the coverage rule: compare level ranges in a source's own check (a Serebii or other row outside the wild file's range for the same forme is a conflict, recorded per ADR 0005).
- Place rows (ticket 113): any status, with `"wildPlaces": true` and a note saying the rows are not encounters. The build fails (`encounter-coverage`) when a game has place rows and the key is not set, when the key is set and the game has no place rows, or when it has no note. The key does not change what the status means.

The Scarlet and Violet rows are one file for both versions. Do not split them by version or give them to a DLC game without a source that says so.

## The XD tables

`scripts/history/xdCodeSource.ts` fetches two JSON exports of PekanMmd/Pokemon-XD-Code (`JSON/XD/Moves raw.json` and `JSON/XD/Pokemon Stats raw.json`) and its `LICENSE` at a pinned commit (`XDCODE_COMMIT`) with a blobless depth-1 `git fetch`, and keeps a numbers-only extract in the source cache (`xdcode/`). The exports carry names and descriptions, and the extract drops them: only numbers and flags are kept. `manifests/source-manifest.json` records the commit and the sha256 of each export and of the repository `LICENSE`. A cached or fetched extract whose commit or licence hash differs from the pin fails the build.

To move the pin:

1. Check that `LICENSE` is still GPL-2.0 and that no file read carries other terms, then set the new `XDCODE_COMMIT` and `XDCODE_LICENSE_SHA256`.
2. Run a build with `--refresh xdcode`. A changed row count, a key set the extract was not written for, a flag that is not a boolean or a value out of range fails with the file and row. If the layout changed, read the keys again and update `MOVE_KEYS`, `SPECIES_KEYS` and the row counts.
3. Fix `tables/xd-code-formes.json` and `tables/xd-code-moves.json` if `xdcode:forme-map` or `xdcode:move-map` fails: every row of both tables is mapped or listed as unread. The species rows are in Generation 3's own order after row 251, not national order. Add a changed ability number to `tables/xd-code-abilities.json`: the numbers are the game's (Air Lock is 77).
4. Resolve each new disagreement with another source: either fix the data or add an entry to `exceptions/history-conflicts.json`, citing the table, commit, file and row. Update `tests/golden/*` with `bun run golden --write --fixtures`, then `bun run fixtures:trim` for `tests/fixtures/pipeline/xdcode.json.gz`.

`JSON/XD/Move Effects.json` is a list of descriptions indexed by effect number, with a trailing comma, so the extractor removes the comma before parsing. It keeps only the effect numbers whose description is exactly "harshly lowers foes <stat>" (`harshlyLowers`), and no text. `effectFields` reads those as a two-stage drop, and `xdcode:move-map` holds the readings of 58, 60 and 62 to the ordinary moves that share them. Effect 214 (Shadow Mist) has none. Effects 48 (a 25% recoil, shared with Take Down and Struggle where the base differs), 215, 216 and 217 describe a weather change, a screen removal and a half-HP loss for every Pokémon, which `hpCut`, `weather` and `removesScreens` hold. The build fills their fields from Bulbapedia's `Shadow move` page instead (`scripts/history/bulbapediaShadow.ts`, page version 2): `readSentence` turns each move's description into stat changes, ailments, a recoil flag, an HP cut, a weather with its duration and a screen removal, `checkEffectText` holds the sentence to PokeAPI's effect text (which also supplies the screen list),  `checkBulbapediaShadow` holds those rules and the power and accuracy columns to the table for the 14 moves whose effect number is read, and the build stops if they differ. Shadow End's recoil has no fraction in the description, so it stays `no-source`.

Add an effect number to `EFFECTS` in `scripts/history/xdCode.ts` only when `xdcode:move-map` shows `@pkmn` gives every ordinary move that shares it the same fields.

No file of Pokemon-XD-Code is copied or shipped, and no name or description is read into the extract. The tables are numbers; do not add a text field.

## The pret tables

`scripts/history/pretSource.ts` fetches the base data of five pret repositories (pokered, pokegold, pokecrystal, pokeemerald, pokefirered) at pinned commits (`PRET_PINS`) with a blobless depth-1 `git fetch` and a sparse checkout of the paths in `PRET_PATHS`, and keeps a numbers-only extract in the source cache (`pret/`). None of them has a licence file, so `manifests/source-manifest.json` records, per repository, the commit, the SHA-256 of `README.md` (the licence evidence) and one SHA-256 over the names and hashes of the files read. A cached or fetched extract whose commit or README hash differs from the pin fails the build.

To move a pin:

1. For that repository, check that it still has no licence file in its root and that its README names no terms (a new `LICENSE`, `COPYING` or notice, or a README that restricts the data, stops the step: see ADR 0005). Then set the new commit and README hash in `PRET_PINS`.
2. Run a build with `--refresh pret`. The extractor fails on a layout it was not written for: a base stats file with another number of data lines, a species block with another key set, a preprocessor condition inside the species table, an unknown constant or a value out of range. Read the new layout and update `scripts/history/pretSource.ts`.
3. Fix `tables/pret-formes.json`, `tables/pret-items.json` and `tables/pret-abilities.json` if `pret:forme-map` or `pret:item-map` fails: every national number 1 to 386 maps to its default forme, and every item number a species holds maps to a pkdex item id or is listed unmapped with the reason. Item and ability numbers are the games' own.
4. Resolve each new disagreement with PKHeX or PokeAPI (`history:conflict`): fix the data or add an entry to `exceptions/history-conflicts.json` citing the repository, commit, file and row. Update `tests/golden/*` with `bun run golden --write --fixtures`, then `bun run fixtures:trim` for `tests/fixtures/pipeline/pret.json.gz` (and restore the fixtures of sources you did not change).

No file of any pret repository is copied or shipped and no name or text is kept. The extract is numbers; do not add a text field.

## The Serebii pages

`scripts/history/serebiiSource.ts` reads the pages of `SEREBII_PAGES` (Legends: Arceus moves, three wild held item lists, the Z-A and Arceus zone lists, and the Pokémon Champions usable moves, updated attacks and Pokémon index pages), the 75 area pages of `PLACE_PAGES` (Paldea, Kitakami, Terarium), the 153 per-move pages of `ARCEUS_CRIT_MOVES` and the 254 species pages the Champions index links (`/pokedex-champions/<slug>/`), one request at a time, 3 seconds apart, under the client name `pkdex-data-build`, after reading `robots.txt`. Any status but 200 stops the fetch, and a disallowed path is refused. The pages are not kept: the source cache (`serebii/`) holds five numbers-only entries (`extract`, `effects`, `styles`, `move-effects`, `drops`), `retrieved` is the date of the newest one, and `manifests/source-manifest.json` has the SHA-256 of each page's rows (`places/<map>` for the area pages, one per map, `arceus/crit` for the per-move pages and `champions/abilities` for the species pages). A full refresh is about 495 requests (`robots.txt`, 10 list pages, 75 area pages, 153 per-move pages and 254 species pages), so run it with `--refresh serebii` only on purpose and over one session.

Per-move pages (ticket 114): `ARCEUS_CRIT_MOVES` is the link name of each Legends: Arceus move whose crit ratio had no source, and each page is `/attackdex-swsh/<name>.shtml`, which holds the move's Sword and Shield block and its Legends: Arceus block. `CRIT_RATIO_OF_PERCENT` in `scripts/history/serebii.ts` is the only percent-to-ratio rule (4.17 is 1, 12.5 is 2, None on a status move is 1). The build fails (`serebii:crit-percent`) on any other rate and (`serebii:crit-rule`) when the rule applied to a page's Sword and Shield block differs from `@pkmn`'s Generation 8 value, so a new rate such as 50 needs a decision and a table entry, not a fallback. A move whose page type or category differs from the shipped one is not read (the three conflicts of `exceptions/history-conflicts.json`).

Champions pages (tickets 117 and 118): `champions/moves` is `/pokemonchampions/moves.shtml`, one row per usable move (520) with the move's PP, power and accuracy, and `champions/updatedattacks` repeats 30 of them beside their Scarlet and Violet row. The Champions PP of a move is the page's PP, and for a roster move the page does not list (Forest's Curse, King's Shield, Power Shift, Soft-Boiled and Spore) the rule of the pinned Champions mod (`championsPpOf` in `scripts/history/serebii.ts`: a base PP above 20 is cut to 20, then 5, 10, 15 and 20 become 8, 12, 16 and 20). The build fails (`serebii:champions-pp-rule`) when the page and the rule differ on any move, so after an `@pkmn/mods` or Serebii change decide the difference by hand before anything is read. The species pages give each form block's ability keys (`champions/abilities`). A species or move the index adds needs no entry unless its key does not equal a pkdex id (`tables/serebii-names.json`).

Sword and Shield held items (ticket 115): the page is `swordshield/holditems.shtml`, one row per species or form, and `HELD_PAGES.swsh` says it has 217 rows. A row with a form icon (`/icon/027-a.png`) has a `tag`, and its forme is the `heldForms` entry `<number>-<tag>` of `tables/serebii-names.json` (11 today: the Alolan forms of 27, 28, 37, 38, 50, 51, 52, 53 and 105, and the Galarian forms of 83 and 110). The icon's number must equal the row's national number, or the parse fails. A row whose chance the game's table does not confirm (a species that carries one item in two slots, listed at 100%) needs a `heldSkip` entry `swsh:<key>` with a reason (9 today). The page's chances must be 5, 50 or 100 (`serebii:held-chance`). To re-check the page against the game, run `.plan/maps/all-generations/assets/115-swsh-held-slot-check.py` on PKHeX's `personal_swsh` and the page. The page names no species of The Isle of Armor or The Crown Tundra, so those two games have no row.

Area pages: `PLACE_PAGES` is each map's own index (its `<select>` of pages) minus the pages that join to no PokeAPI location (the Great Crater of Paldea, the Zero Gate, Research Stations 1 to 4 and Blueberry Academy). A page joins to a location when the letters and digits of its file name equal the location's name, with or without the `paldea-` prefix. A new page in an index needs a new entry and, for a form the page names that `tables/serebii-names.json` does not have, a `placeForms` or `placeTags` entry with a reason. The build fails (`serebii:places-names`) on an unjoined page, a form with no entry, an entry no page uses, and a Pokémon with no pkdex species. A wild species that PKHeX's Paldea wild file lacks is dropped and a warning (`serebii:places-pkhex`) until `exceptions/history-conflicts.json` records `forme:<forme>:places:<group>`.

## The Bulbapedia pages

`scripts/history/bulbapediaSource.ts` reads the pages of `BULBAPEDIA_PAGES` through the MediaWiki API (ticket 119, [ADR 0005](./adr/0005-raw-game-data-sources.md), update 2026-12-14). The list holds eleven pages and the 88 BDSP pages (ticket 123 adds the power and accuracy cells to the `legends-arceus-moves` extract, and Serebii's move mastery page gives the same styles a second reading): `action-speed` (ticket 142, the Legends: Arceus action time modifiers, read against Serebii's Speed Value tables), `legends-arceus-moves` (ticket 121, the Legends: Arceus move effects), `legends-arceus-move-pages` (ticket 169, each move's own page, for the numbers of its Legends: Arceus block), `statusCondition` (ticket 122, frostbite and drowsy; community-compiled with no higher-tier check) `legends-za-moves` (tickets 126 and 134, the power check of the Legends: Z-A Plus Move and Rogue Mega Evolution variants against the za-textport dump; ticket 160 takes the cooldowns from the dump) `shadow-moves` (ticket 125, the Shadow move effects), `shadow-pokemon` (ticket 128, the List of Shadow Pokémon), `shadow-rush` (ticket 166, Colosseum's Shadow Rush power and HP cost), and `effortLevel` and `grit` (ticket 124, the Legends: Arceus effort levels: the multiplier and the IV thresholds are cross-checked against PKHeX's `IGanbaru.cs`, and the two pages' Grit bands against each other, which is not a higher tier); `effortValues` (ticket 155, the Effort values page's sentence that Legends: Arceus still adds effort values, which `tables/mechanics.json` cites for its `effortYield` state); 88 `bdsp-*` pages (ticket 127, the Brilliant Diamond and Shining Pearl wild tables, one page for each place that uses `Template:Catch/entrybdsp`, listed in `scripts/history/bdspExtract.ts`; PKHeX's wild files check each row); a ticket that fills a further gap adds its page. Never read rendered HTML, and never put prose in an extract.

Legends: Arceus move effects (ticket 133): where Serebii's and Bulbapedia's readings of a move's effect sentences differ, or one reads it and the other cannot, the build fails with `history:conflict` on `move:<id>:effects:legends-arceus`. The move ships no effect either way. To accept it, add an entry with that key and a reason to `exceptions/history-conflicts.json`; the entry fails as stale once the two sites agree again.

To add a page:

1. Add an entry to `BULBAPEDIA_PAGES`: the `title` of the page, a `version` (1 for a new extractor) and an `extract(wikitext, where)` that returns numbers and short join keys. Parse the wikitext for the one table or template you need, and fail with a message on a layout you did not expect, as the Serebii parsers do. Test it on a small wikitext string written by hand, not on a copy of the page.
2. Run a build with `--refresh bulbapedia`. It requests robots.txt once and then each new page, 5 seconds apart, under the client name `pkdex-data-build`. Do not raise the pace or run two builds at once: the 5 seconds is per process, and the site asks for it. Each page is cached on its own (`.cache/sources/bulbapedia/`), as its extract and revision id, so an old page is not requested again unless its `version` changes or you refresh.
3. `proseProblems` rejects an extract that holds a string over 40 characters, a sentence break or markup. Fix the extractor rather than the check.
4. The value a page fills is a `community-compiled` value. Compare it with every higher tier that holds the same field and record a disagreement in `exceptions/history-conflicts.json`. Where no higher tier holds it, say so in the ticket's report.
5. Run `fixtures:trim` so `tests/fixtures/pipeline/bulbapedia.json.gz` holds the new extract, and add the licence text of CC BY-NC-SA 2.5 to `LICENSE-DATA` with the first shipped value (done for the first page by ticket 121).

### The BDSP pages

A fresh clone with no `.cache/sources/bulbapedia` makes 88 requests at 5 seconds each, about 8 minutes, in any build that reads `BULBAPEDIA_PAGES`, including `bun run build`. Copy the cache from another checkout first, or run `build:fixtures`, which reads the committed fixture and never requests. To change which sections fill which game areas, edit `tables/bdsp-encounter-areas.json` (page id, then section or floor, to PokeAPI area names). The `bdsp:rows` check errors on an area name that no longer exists, a page the table names that the build does not read, and a page with no rows. `bdsp:left-out` counts what is not shipped and why.

The manifest records each page's title, revision id and the SHA-256 of its extract, and the date of the newest request. A page changes on the wiki without notice, so a refresh can change a revision and an extract. Review the difference before committing it.

## Tiering a source

Every source has a trust tier, an update cadence and a one-sentence basis ([ADR 0006](./adr/0006-source-trust-tiers.md)). The build fails for a source without them. When you add a source:

1. Add the source, as for any source. A fetched source with one value gets an adapter (`SourceAdapter` in `scripts/pipeline/adapter.ts`) in its own file, listed in `scripts/pipeline/adapters.ts` at its place in the manifest's order. The seed, `--refresh` name, manifest entry, fake and fixture file all follow from that list, so also commit its fixture to `tests/fixtures/pipeline/`. A source that is not fetched gets its entry in `SourceManifest` in `scripts/pipeline/manifest.ts`.
2. Add an entry under the same key to `SOURCE_TRUST` in `scripts/pipeline/sourceTrust.ts`:
   - `tier`: `game-data` for numbers read from the game's own files or a literal disassembly of them, `curated-database` for a maintained database built from game data and community checks, `community-compiled` for pages compiled by hand or by tool (read only for gaps and cross-checked against a higher tier), `derived` for what pkdex computes itself. If two fit, take the lower trust: a source that republishes another source's numbers has that source's tier at best.
   - `updates`: `continuous`, `per-game-update`, `frozen` or `manual`, as the upstream behaves. This is not how pkdex pins it.
   - `basis`: one sentence, at most 160 characters, saying why that tier.
3. Run `bun run docs:schema`, `bun run api-report` and `bun run release fingerprint` if the closed sets changed, and add the key to the `Meta.trust` summary in `src/records.ts` if it lists the keys. Add the tier to the new source's ADR 0005 dated section.
4. Update `manifests/source-manifest.json` by a build, or by hand with `trust` copied from `trustFor`, then recompute `sourceManifest.sha256` in `manifests/build-manifest.json`.

A tier says trust, not licence: the licence goes in `NOTICE`, `LICENSE-DATA` and ADR 0005.

## Filling missing values by hand

Where no source supplies a value, the data holds a missing marker. [manual-fill.md](./manual-fill.md) describes the file that fills one.

## Rights requests

A rights holder opens a GitHub issue or emails the package author. Act promptly on a valid notice. There is no fixed deadline. Remove the named content in a patch release: add a text redaction to `exceptions/text-redactions.json`, or change the source rule if a whole field is at fault. Then run `npm deprecate` on the affected versions. Do not unpublish.

## Moving off jsDelivr

The README tells CDN users to pin an exact version through jsDelivr. If jsDelivr objects or stops serving the package, deploy the release zip to GitHub Pages from the publish job and change the URLs in the README's Data sources section. The client reads any base URL, so consumers change only that value. No Pages site exists now.
