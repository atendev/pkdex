# Serebii fills: Arceus crit ratio, Sword and Shield held items, DLC item prices

Branch `wayfinder/serebii-fills` (off `wayfinder/all-generations-master`), 2026-12-10. Tickets 114, 115 and 116. Numbers, ids and field names only; no page text is quoted. Serebii stays an approved numbers-only `community-compiled`, `updates: manual` source. dittobase, pokemondb, PowerPyx, op.gg, project-arceus and Serebii's `/pokearth/hisui/*` were not touched.

## Access (tickets 114 and 115)

- `robots.txt` read first: it disallows only `/hidden/ranch/` and `/crossword/`, as before. Client name `pkdex-data-build`, at least 3.2 seconds between requests, pages kept in the session scratchpad outside the repo, one request at a time from one script that stops on any status but 200.
- 160 requests of the 170 allowed. No 403 and no 429. Breakdown: `robots.txt` (1), the Legends: Arceus attacks page for the link names (1), 153 per-move pages, three of them first tried under `attackdex-sv` (the page there has no Arceus block, the `attackdex-swsh` page has), one 404 (a slug guessed without its hyphen) and the Sword and Shield wild held item list (1).

## Fill 1: Legends: Arceus crit ratio (ticket 114)

- Field: `critRatio` is `@pkmn`'s stage plus one (1 base, 2 one stage up). Always-critical moves hold 1 (no `willCrit` field), status moves hold 1.
- Rule (`CRIT_RATIO_OF_PERCENT`, `scripts/history/serebii.ts`): 4.17 is 1, 12.5 is 2, None on a status move is 1. Nothing else is accepted.
- Verification, as asked: where the stage is known and unchanged the rule gives it on every move. The Sword and Shield block of each page, read through the rule, equals `@pkmn`'s Generation 8 value for 144 of the 144 moves Sword and Shield has. 148 of the 153 moves have the same rate in their Arceus and Sword and Shield blocks; 142 of those are in the shipped Generation 8 or 9 data and the rule gives the shipped stage on 142 of 142 (0 misses). Both checks are build checks and fail on one miss.
- Filled: 150 of 153. 148 equal the shipped value, so the Arceus group inherits it with no overlay and no marker. Dragon Claw and X-Scissor read 12.5% in Arceus (4.17% in Sword and Shield), so they get ratio 2. 23 of the 150 are status moves read through None.
- Not read: Spikes, Stealth Rock and Double Hit stay `no-source`. The per-move block agrees with the attacks page's category, and the category differs from the shipped one (the ticket 106 conflicts), so as for power and accuracy the row is not read.
- Conflicts: none new. The three existing entries in `exceptions/history-conflicts.json` now carry the new evidence and the ADR 0005 note on them says so. Spikes and Stealth Rock: physical with a crit rate of 4.17% in the Arceus block (no rate in the Sword and Shield block, where both are status). Double Hit: status with crit rate None in the Arceus block and 4.17% in the Sword and Shield block. So the Double Hit list row is not a shifted row; Serebii gives the same value on both pages, and a higher tier would have to settle it.
- Unexpected: the three moves Dark Void, Judgment and Seed Flare are in neither Sword and Shield nor Scarlet and Violet, and their Arceus block is on the `attackdex-swsh` page, not the `attackdex-sv` one. Nine of the 153 moves are not in Sword and Shield; the page still holds their Arceus block.
- Fixture build `no-source`: 10,085 before, 9,935 after (`move.critRatio` for `legends-arceus` 153 to 3).
- Added: `ARCEUS_CRIT_MOVES`, `parseArceusCrit`, `extractCrit`, `arceus.crit` in the extract, `Serebii.arceusCrit`, `checkSerebiiCrit`, `critRatio` in the Arceus history fields, manifest hash `arceus/crit`, fixture, tests, NOTICE and LICENSE-DATA lines, ADR 0005 section, limitations, maintaining, CHANGELOG, `tests/golden/moves.json` and `history-facts.json`.

## Fill 2: Sword and Shield wild held items (ticket 115)

- Page: `/swordshield/holditems.shtml`, one request (the 160th). 217 rows; each is a national number, a species key, an optional form suffix from the icon and each item's key with its chance in percent.
- Forms: 11 rows carry an Alolan (`-a`) or Galarian (`-g`) icon suffix and go to their own formes through `heldForms` of `tables/serebii-names.json`. The parser fails when an icon's number differs from the row's, so a wrong form cannot slip through.
- Cross-check (as batch D did for BDSP): PKHeX's `personal_swsh` has item slots at 0xC (50%), 0xE (5%) and 0x10 (100%). 208 of 217 rows agree with the table on the number of items, the chances and the item, and each item key maps to one item number and the reverse. Script: `assets/115-swsh-held-slot-check.py`.
- Skipped, by name: Lapras, Snorlax, Mew, Shuckle, Miltank, Celebi, Jirachi, Munchlax and Volcarona. Each carries one item in two slots and the page lists 100% where the table does not confirm it. They have no row (`heldSkip`, with the coverage notes).
- DLC: the page lists no species of The Isle of Armor or The Crown Tundra (highest number 879) and has no DLC row, so those four games stay `not-in-sources`.
- Added: 226 rows each for Sword and Shield (208 formes), `heldItemCoverage` `present` for both (the count is now 33 `present`, 14 `not-in-sources`), `HELD_PAGES.swsh`, a `tag` on a held row, `heldForms`, `HELD_CHANCES` (5, 50, 100), manifest hash `swsh/holditems`, fixture, tests, NOTICE and LICENSE-DATA lines, ADR 0005 section, limitations, maintaining, CHANGELOG and the regenerated `tests/golden/formes.json`.
- Conflicts: none. PokeAPI has no held item rows for the games, so nothing was overridden. One item key (`prettyfeather`) needed a name map entry (Pretty Wing).
- Fixture build `no-source`: 9,935 before and after. The held item gap was a coverage status, not a per-forme marker, so the count does not move. `heldItemCoverage` goes from 31 to 33 `present`.

## Fill 3: DLC item prices (ticket 116), not filled

- The 56 values: 14 per DLC group (The Isle of Armor, The Crown Tundra, The Teal Mask, The Indigo Disk): 12 Poké Balls and TM01 and TM02.
- Evidence asked for (DLC against base, both in PokeAPI): PokeAPI has no price row for any DLC group, so there is no pair to compare. Equal wherever both are known holds only because nothing is known. The rule was not added and no price was written.
- Why a rule is risky: the snapshot price is Scarlet and Violet's, but the two Sword and Shield DLC packs belong to Sword and Shield, and those two games disagree on the sell price of all 12 shared Poké Balls (double in Sword and Shield). A rule must name a base group per DLC group. Sword and Shield's TM01 has a buy price and TM02 none, and Scarlet and Violet's TMs a sell price only.
- The only DLC and base pair in the data is Mega Dimension and Legends: Z-A (another game): the Z-A dump agrees with PokeAPI on all 12 buy prices. A hint, not evidence for the four.
- Options: (a) accept a per-DLC-group rule for the 12 balls (Isle of Armor and Crown Tundra take Sword and Shield, Teal Mask and Indigo Disk take Scarlet and Violet) with a build check and a test, TMs left `no-source`; (b) find a source for the DLC shops; (c) leave the 56 as they are.
- Fixture build `no-source`: 9,935 before and after. No page fetched for this fill.

## Totals

- Requests: 160 of 170 (no 403, no 429).
- Fixture build `no-source`: 10,085 before all fills, 9,935 after Fill 1 (150 fewer), 9,935 after Fill 2 (unchanged, a coverage status), 9,935 after Fill 3 (unchanged, not filled). `heldItemCoverage`: 31 `present` before, 33 after.
- `manifests/build-manifest.json` `sourceManifest.sha256` is refreshed. The data-file hashes in it wait for a full build.
