---
type: task
blocked_by: [017-one-time-pokemon, 018-wild-places]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T20:11:19Z
---

# Fill encounter holes in older games

## Question

Omega Ruby, Alpha Sapphire, shaking grass and the other PokeAPI holes from Bulbapedia, checked by PKHeX's wild files; Solaceon Ruins rows, the Backlot and the Brilliant Diamond and Shining Pearl forms.

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md). Read their Answers. Do not reopen them.

## Tests

- PokeAPI's row stays where it has one, and every difference is reported.
- Solaceon Ruins gives 28 rows with `spot` and `rate`.

## Done when

- [ ] Coverage tables show the new state of each game.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/fill-encounter-holes-older-games`; the work is in the `wip:` commits above this note. No council round has run.

Done: BDSP Solaceon Ruins (28 rows per game, `spot` and `rate`), Backlot and look rows. Gen 6/7 hole filling (`scripts/history/catchExtract.ts`, `catchEncounters.ts`, `decodeSlots`): a trial run on the real pages fills 1,006 rows (ORAS 434 each, SM 41 each, USUM 28 each; X and Y none). Docs, NOTICE, LICENSE-DATA, ADR 0005, CHANGELOG, coverage notes and fixtures written. Type check was clean before the last small edits.

Left, in order:
1. Full tests: 2050 pass, 28 fail. Delete the gitignored `data/` I built (likely the "real build" failures), run `bun run api-report`, fix `tests/transform/encounters.test.ts` expectations and goldens for the new coverage notes (a note's `cite` must be an issue or PR, or the test must allow Bulbapedia) and `wildPlaces` on BD and SP; see the packed-tarball test.
2. Coverage notes: X and Y got no rows, so their new note should not claim any.
3. `bun run typecheck`, `bun run docs:check` (after `bun run compile`).
4. Write `assets/019-encounter-holes-report.md`, deslop, council-audit, resolve the ticket.

Decisions (decided in auto mode): a hole is an area, game and method PokeAPI has no row for; "Tall grass", cave and sand count as covered by `walk` or `rough-terrain`; a spot with several tables summing past 100 is left out; areas are matched by heading, else the main or only area, else left out; DexNav, Island Scan, ally and gift tables are left out. User answer: the shell guard held one edit command and the user chose Run it.

Scratch (may be cleared): `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-cbdc7af8-8664f9794606f20a/ce31c061-a718-4cb8-9155-18f5b28b78e3/scratchpad` holds the 229 pages (`wiki/`), `pkhexwild.json`, `bin/run.ts` (trial run, writes `findings.txt`). Refetch with `bin/wiki.py`, one request every 5 seconds.
