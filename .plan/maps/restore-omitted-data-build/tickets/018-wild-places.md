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

Branch `t3/ship-wild-places-pokewalker-auto-2`, the second `wip:` handoff commit (the old branch `t3/ship-wild-places-pokewalker-auto` is behind).

Done: everything in the first note's steps 1 and 2 (typecheck passes, public types, `undergroundLevels()`, schema checks, layout, `api-report`, `docs:schema`), cave divider labels shortened, tests `tests/history/spawns.test.ts` plus unlock, rare and seven-places tests, first drafts of CHANGELOG, NOTICE, LICENSE-DATA, limitations and ADR 0005.

Stopped: `bun run build` got HTTP 503 from Bulbapedia on "Riverbank Cave". This was the second 503 on this ticket, so it was not run again. The pipeline has never completed.

Left, in order:
1. `bun run build` (cache is `.cache/`, copied from the main checkout; ask before retrying if it was not agreed). Check row counts, `tables/bulbapedia-forms.json` errors, the level table.
2. `bun run generate`, `bun run build:fixtures`, `bun run docs:regions`, `bun run api-report`.
3. `bun test tests`: 29 fail now, mostly because the pipeline fixtures lack the new pages and PKHeX `fixed`. Also the `extractBdsp` test on page versions expects 2, caves are now 3.
4. `bun run docs:check`; put real counts in limitations and CHANGELOG; CONTEXT.md terms.
5. deslop, council, decision report, `## Answer`.

Decisions (auto mode):
- A detailed row replaces the bare Serebii row with the same place, kind and forme.
- Grand Underground: separate visible and rare rows.
- Not shipped, list as gaps: Mega Dimension hyperspace lists, Saison Canal and other non-zone Z-A pages, gift and mission-only rows, Paldea `entry9/special` rows, herd `group` values, the Research Station story battles.
- Great Crater ships its table of fixed encounters.
- `rate`, `spot` and Solaceon rows belong to ticket 019, as do ORAS and Backlot.

Council: not started, round 0.
