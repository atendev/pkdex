---
type: task
blocked_by: [017-one-time-pokemon, 018-wild-places]
assets: [assets/019-encounter-holes-report.md]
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

- [x] Coverage tables show the new state of each game.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

The holes are filled. In a trial on the real Bulbapedia pages, 1,006 rows fill them: Omega Ruby and Alpha Sapphire 434 each, Sun and Moon 41 each, Ultra Sun and Ultra Moon 28 each. X and Y get none, because no row of their pages passes the rules. PokeAPI's rows stay, and the build reports species, level and rate differences, 280 in the trial. Solaceon Ruins ships as 28 `wildPlaces` rows per game with `spot` and `rate`, and the Backlot and the Shellos, Gastrodon and Unown looks ship for Brilliant Diamond and Shining Pearl.

Left out and listed in `docs/limitations.md`: split areas the page does not name, spots with several tables, special tables and methods PokeAPI has no name for.

The trial used every forme as the roster, so a real build can fill fewer rows. No full build was run, and `manifests/` still need a fresh-source build. Decisions and the audit: [report](../assets/019-encounter-holes-report.md).
