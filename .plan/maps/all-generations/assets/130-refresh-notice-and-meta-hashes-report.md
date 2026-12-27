# Decision report: manifest refresh and side-game table (tickets 130 and 149)

## Result

One full online build covered both tickets. It passed with 0 errors. The work commit is `9d903dc`.

**Did any other hash move?** Yes. Against `792eb79`, `manifests/build-manifest.json` shows:

- **Entities added:** dropTiers 19, effortLevels 1, formeDrops 224, formeWildPlaces 554, formeWildZones 291, statusConditions 2.
- **Entities changed:** encounters for Brilliant Diamond (0 to 1581) and Shining Pearl (0 to 1579), history.forme (7734 to 7754), history.item (16265 to 16343), history.move (5116 to 5490), items (2236 to 2262).
- **Files:** 13926 in total. 1098 added (1069 under indexes, 26 items, status-conditions.json, drop-tiers.json, effort-levels.json), 1889 changed (581 moves, 523 species, 417 items, 225 indexes, 112 location-areas, 24 sprites, and root files including NOTICE, LICENSE-DATA, meta.json, manifest.json, games.json and version-groups.json), none removed.
- **Upstream movement:** PokeAPI's formSprites, itemPrices and sprites queries have new content hashes. The Serebii arceus/effects and arceus/styles pages and 92 Bulbapedia pages are new to the source manifest from earlier tickets. No existing Serebii or Bulbapedia page hash changed. The 1889 changed files are not split between upstream movement and merged tickets.

All 13926 manifest hashes match the built `data/` files, with no file missing or extra. The NOTICE and LICENSE-DATA hashes match `sha256sum` of the repo files. `statusConditions` and `status-conditions.json` are now listed.

**Did any other side-game row move?** The universe gained 12 fields and lost none. There are still 7 groups.

- `legends-arceus` no longer lists `forme.evYield` as missing. It also lost `forme.abilities`, `move.pp` and `species.eggGroups`, and gained `move.styles`.
- `lets-go-pikachu-lets-go-eevee` lost `forme.evYield` and `species.eggGroups`.
- `legends-za` lost `forme.abilities`, `forme.evYield`, `move.critRatio`, `move.drain`, `move.heal`, `move.power`, `move.recoil`, `move.type` and `species.eggGroups`, and gained `move.rogueMega`. Its own-source list gained `forme.abilities`, `forme.evYield`, `forme.types`, `move.critRatio`, `move.drain`, `move.heal`, `move.power`, `move.recoil`, `move.type` and `species.eggGroups`.
- `colosseum`, `xd`, `brilliant-diamond-shining-pearl` and `champions` have the same own and missing lists. Only the new fields were added to their inferred columns.

The CI confirmation that ticket 130 asks for is the master's batch run. No CI run was started here. The build reads live sources, so a later upstream change would move hashes again.

## Decisions

| Question | Options | Choice | Who |
|---|---|---|---|
| The BDSP labels tripped the prose guard | Loosen the guard, or keep labels only on the pages the build reads | Keep labels only on those pages | implementer |
| Almar's item markup changed | Match the old markup, or read the new labeled lines | Read the new lines. The result matches the Dec 10 extract, 185 items per game | implementer |
| Stale Bulbapedia, Serebii and za-textport fixtures, and golden moves | Leave the tests failing, or refresh from the build | Refresh | implementer |
| The source cache copied from the main checkout was a trimmed fixture cache | Build from it, or delete its entries and fetch | Delete and fetch, in the first worktree | implementer |

## Audit

Council of two seats. GPT was skipped because Copilot had 17 credits left.

- Round 1: claude DISAPPROVE 5 (no proof of the commit or table diff, no exact counts). Gemini was cancelled unread.
- Round 2: claude DISAPPROVE 6, gemini APPROVE 8. Claude asked for a per-file split of upstream and ticket changes (rebutted: the ticket asks whether hashes moved, not why) and a row-by-row table check (done). Gemini corrected the commit size to 14 files (+3751 -2168) and showed the two Serebii pages are new, not changed. This report uses the corrected facts.
- Round 3: claude APPROVE 8. Its minor points were an unfilled audit section, missing per-directory counts and the uncommitted report. All three are fixed by this commit. None declined.

## Checks

`bun test tests` 1650 pass, 12 skip, 0 fail. Typecheck, compile and `docs:check` are clean, and `api-report` shows no diff.
