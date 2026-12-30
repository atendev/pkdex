---
type: task
blocked_by: [008-learn-methods, 017-one-time-pokemon]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship Paldea, Hisui and Z-A spawns and the Pokéwalker

## Question

Wider `WildPlace` and `WildZone` rows, the seven new locations, the Pokéwalker courses and the Grand Underground level table (`dex.locations.undergroundLevels`).

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md), [How extra learnset sources ship](../../restore-omitted-data/tickets/011-learnset-shape.md). Read their Answers. Do not reopen them.

## Tests

- The build fails if PokeAPI adds one of the seven places.
- Existing Serebii rows keep their values.
- Pokéwalker rows carry unlock Watts and moves.
- Pokéwalker slots and learn rows come from the same read, and a test checks that they agree.
- The Grand Underground has `unlock` and the rare rows' `rareShare`.

## Done when

- [ ] Every spawn family in ticket 012 ships, with page coverage reported per game.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-wild-places-pokewalker-auto-4`, its last `wip:` commit. Third attempt; the council has not started, round 0 of 5.

Done: all code, public types, schemas, fixtures, docs, CHANGELOG, NOTICE, CONTEXT.md. The offline build fails on the five golden records of ticket 038 alone (fixture text against today's PokeAPI text): leave them. Type check and `bun run docs:check` pass. Test result: 2,043 pass and 1 failed on the location count (1,104, now 1,111 with the seven places); that test is fixed and passes alone. The full suite was not run again after it.

Left, in order:
1. Council on `git diff 231e416e HEAD` (exclude `*.gz` and `api/`).
2. Decision report `assets/018-wild-places-report.md`, `## Answer`, tick Done when, delete this section, commit, push, open the PR if the repo works that way, return `DONE`.

To rebuild: `.cache/sources` is filled in worktree `t3-a066875d-9422b5450ab15538`. `bun run golden --write --offline` writes the data to `.cache/golden/data`; then `git checkout tests/golden`. Link `data` to it for `generate`, and remove the link before the tests.

Coverage: Paldea 51 of 51 pages, Hisui 82 of 83 (Galaxy Hall has gifts only), Z-A 20 of 20. 11,952 place rows, 661 formes. Zone rows: Grand Underground 1,572, Z-A 255, Pokéwalker 324.

Read first: `scripts/history/spawnRows.ts`, `bulbapediaSpawns.ts`, `pkhexForms.ts`, `docs/limitations.md` ("Wild place rows").

Decisions (auto mode):
- A detailed row replaces the bare Serebii row with the same game, place, kind and forme. The key lacked the game, which had dropped 4 rows (Paldean Tauros).
- `appearance` ships from the page's form suffix and PKHeX's form number. It was dropped before.
- PKHeX form 0 is the base forme (Mimikyu had shipped as Busted). Towns ship too: 53 records had been dropped because no page lists them.
- `undergroundLevels()` gives `[]` on a view of any other game.
- The seven-place check compares names and IDs.
- `nearby=yes` means "may only spawn near the area's borders": listed as a gap, as are biomes and gender on place rows.
- Grand Underground: separate visible and rare rows.
- Not shipped, listed as gaps: Mega Dimension hyperspace lists, Saison Canal and other non-zone Z-A pages, gift and mission-only rows, Paldea `entry9/special` rows, herd `group` values, the Research Station story battles, 37 PKHeX spawns at two unjoined numbers, four Minior cores.
- Great Crater ships its table of fixed encounters.
- `rate`, `spot` and Solaceon rows belong to ticket 019, as do ORAS and Backlot.
- Colonnade Hollow (16 rows), Crevasse Passage (2) and Secret Hollow (1) are gaps: PokeAPI has no location for them and ticket 012 allows seven own locations. Surface a ticket for them.
- The alpha level `32-25` (Combee, four Hisui pages) is left out as a misprint. A `?` weight gives no weights or times. A level cell with several ranges gives one row for each.
