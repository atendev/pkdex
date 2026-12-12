# Champions PP and abilities from Serebii

Branch `wayfinder/champions-pp-abilities` (off `wayfinder/all-generations-master`), 2026-12-12. Tickets 117 and 118. Numbers, ids and field names only; no page text is quoted. Serebii stays an approved numbers-only `community-compiled`, `updates: manual` source. dittobase, pokemondb, PowerPyx, op.gg, project-arceus and Serebii's `/pokearth/hisui/*` were not touched.

## Access

`robots.txt` read first (disallows only `/hidden/ranch/` and `/crossword/`). Client name `pkdex-data-build`, at least 3.2 seconds between requests, pages kept in the session scratchpad outside the repo, one script that stops on any status but 200. 318 requests of the 800 allowed: `robots.txt` (1), the usable moves, updated attacks and Pokémon index pages (3), 254 species pages and 60 per-move pages read by hand. No 403 and no 429.

## Champions PP (ticket 117): filled

- The mod's own rule (`@pkmn/mods` 0.11.2 `scripts.ts`): cut a base PP above 20 to 20, then 8, 12, 16 and 20 for 5, 10, 15 and 20 (a move with no PP boosts keeps its PP). Applied to the mod's `pp` row where it has one, else the Generation 9 value, it gives Serebii's usable moves PP on 520 of 520 moves. 423 differ from Generation 9. The page's type, category and accuracy equal the shipped values on 520 of 520 and its power on 518 (Crush Grip, Hard Press).
- Updated attacks page: 30 moves, Champions PP equals the moves page on 30 of 30, the Scarlet and Violet row equals `@pkmn`'s Generation 9 PP on 30 of 30, 28 differ.
- Per-move pages (60: the 30 updated, nine mod-PP moves, 22 across the PP classes): PP and accuracy equal the list on 60 of 60, power on 59 (Spit Up shows 1 against none).
- The mod's 15 literal PP rows are rule inputs. They were shipped as displayed PP: Protect, Baneful Bunker, Spiky Shield, Strength Sap, Wish, Sandstorm, Snowscape, Beak Blast and King's Shield showed 5 against the game's 8. Night Slash (20) was right. This is why no conflict entry is needed for PP.
- Result: 427 of 525 roster moves have a Champions overlay (423 page rows, 4 of the five unlisted moves by the rule; Forest's Curse stays 20). Fixture build `no-source` count unchanged (no marker involved). 19 golden records changed.
- Not filled: Crush Grip power 120 and Hard Press 100 (page fixed power against none; two conflict entries; option: read a fixed power from the page, a user call).
- Option not taken: mark the five unlisted roster moves `no-source` instead of using the rule. The rule is the higher tier and equals the page on all 520 listed moves, so a marker would claim a gap that is not there.

## Champions abilities (ticket 118): nothing to fill, no conflict

- 254 species pages list 228 distinct abilities (every form block, mega forms included). pkdex reads 228 present, equal to the page union. Per species: 254 of 254 equal. Species the roster has and the index lacks: none.
- The 90 `unknown` abilities appear on no page. Neither 315 nor 215 matches. They stay `unknown` (ticket 088 rule). Option for the user: read them `absent` by cited entries, since both sources agree no species carries them; the ticket 068 evidence rule is why this was not done.
- The page layouts needed two parser rules: an ability link name can hold an apostrophe (Dragon's Maw), and Tatsugiri's three Mega formes share one heading.

## Added

`championsPpOf`, `championsModPp`, `checkSerebiiChampions`, `checkSerebiiChampionsAbilities`, the three Champions pages and `champions` in the extract, manifest hashes `champions/moves`, `champions/updatedattacks`, `champions/pokemon` and `champions/abilities`, the refreshed fixture, `tests/history/serebiiChampions.test.ts`, NOTICE and LICENSE-DATA lines, ADR 0005 section, limitations, maintaining, CHANGELOG. `manifests/build-manifest.json` `sourceManifest.sha256` is refreshed; its data-file hashes wait for a full build.
