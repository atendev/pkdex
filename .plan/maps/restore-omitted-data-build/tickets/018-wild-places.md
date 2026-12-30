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

Branch `t3/ship-wild-places-pokewalker-auto-2`, its last `wip:` commit. Second attempt; the council has not started, round 0 of 5.

Done: code, public types, schemas, API report and schema pages, ticket tests, drafts of CHANGELOG, NOTICE, LICENSE-DATA, limitations and ADR 0005. On 2026-12-30 at 12:05 CST the build read all of Bulbapedia with no 503. Every page is now in `.cache/sources` of `/home/aten/.t3/worktrees/pkdex/t3-44b47086-7d5a5dae3e6f7a4e`: copy it, and use `bun run build --offline`. Thirteen Bulbapedia extracts there were copied from the cache of worktree `t3-55250dc6-9affc3257f9b4d13` (same page and extractor version).

Build errors left: five golden records only: `venusaur`, `weakness-policy`, `macho-brace`, `antidote`, `flower-sweet`. Not looked into. Read each difference before accepting it with `bun run golden --write`.

Left, in order:
1. Settle the golden records and finish the build. `data/` has never been written.
2. Check `merge` in `scripts/history/spawnRows.ts`: its key has no game, so a Scarlet-only table row also drops the bare Violet row of Serebii. Count those rows. The ticket says existing Serebii rows keep their values.
3. Update the pipeline fixtures (`scripts/trim-fixtures.ts`) with the new pages and PKHeX `fixed`; then `generate`, `docs:regions`, `api-report`.
4. `bun test tests`: the last full run had 29 failures and 1 error, 15 of them from the missing fixture pages. Fix `undergroundZones.test.ts` counts (782 and 790).
5. `bun run docs:check`; real counts in limitations and CHANGELOG; page coverage; CONTEXT.md terms. Find out what `nearby=yes` on Hisui rows means: it is not read.
6. deslop, council, decision report, `## Answer`.

Coverage from the build report: Paldea 51 of 51 pages, Hisui 82 of 83 (Galaxy Hall has gifts only), Z-A 20 of 20, Grand Underground 1,572 rows. Left out: 90 PKHeX fixed spawns with no place, 12 with no forme, 10 Hisui gift rows, 4 Z-A mission rows, 1 Hisui row PKHeX lacks.

Decisions (auto mode):
- A detailed row replaces the bare Serebii row with the same place, kind and forme.
- Grand Underground: separate visible and rare rows.
- Not shipped, list as gaps: Mega Dimension hyperspace lists, Saison Canal and other non-zone Z-A pages, gift and mission-only rows, Paldea `entry9/special` rows, herd `group` values, the Research Station story battles.
- Great Crater ships its table of fixed encounters.
- `rate`, `spot` and Solaceon rows belong to ticket 019, as do ORAS and Backlot.
- Colonnade Hollow (16 rows), Crevasse Passage (2) and Secret Hollow (1) are gaps: PokeAPI has no location for them and ticket 012 allows seven own locations. Surface a ticket for them.
- The alpha level `32-25` (Combee, four Hisui pages) is left out as a misprint. A `?` weight gives no weights or times. A level cell with several ranges gives one row for each.
