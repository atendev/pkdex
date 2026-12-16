# Ticket 138: Arceus evYield is not did-not-exist

## Decision

`forme.evYield` for Legends: Arceus does not take `did-not-exist`. Bulbapedia's Effort values page says the game still adds effort values after a battle (no view, no effect on the game's stats, HOME keeps them). PKHeX's `personal_la` table has a yield on 318 rows, and the build reads it for 279 formes, 117 of them different from Sword and Shield's row (Kleavor, the Hisuian formes). `scripts/history/formeOverlays.ts:186-187` writes that yield before the mechanics branch, so only a forme with no mapped row falls to `no-source`. The mechanics enum for `effortYield` has no `absent` choice that would reach `did-not-exist` for the group either way. The claim "Arceus has no effort values" in the docs was wrong, and three sentences are fixed.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Does Arceus take `did-not-exist` for `evYield`? | `did-not-exist`; keep `no-source` | Keep `no-source` for formes with no mapped row, table yield otherwise. A source (Bulbapedia, PKHeX) shows formes give effort values. | main thread |
| 2 | Move the `legends-arceus` `effortYield` state to `present`? | `present`; keep `not-in-sources` | Keep `not-in-sources`: the mechanics checks have no PKHeX evidence, and `MECHANIC_SOURCES` has no `pkhex`. Reason text rewritten. Surfaced as a task. | main thread |
| 3 | Pin the behaviour with a test? | none; Kleavor and Bulbasaur test | Test in `tests/history/formeOverlays.test.ts`: Kleavor takes PKHeX's `{atk:2}`, Bulbasaur gets `no-source`. | main thread |
| 4 | Regenerate `tables/side-game-fields.json` and its docs table (which lists `forme.evYield` missing for `legends-arceus`)? | now; surface | Surface: it needs a full online build and the cache lacks PokeAPI and Serebii. | main thread |

## Audit

Council, auto mode, two seats (gpt skipped: Copilot credits 18, at or under 20). Deslop found nothing.

- Round 1: claude 7 DISAPPROVE, gemini 8 APPROVE.
- Round 2: claude 7 DISAPPROVE (279 formes and 318 rows are different units), gemini 9 APPROVE.
- Round 3: claude 8 APPROVE, gemini 9 APPROVE. APPROVE.

Fixed: the mechanics reason and the docs said the table held a yield "for each forme" (overstated, now 318 rows and 279 mapped formes, without subtracting one from the other); the docs now say a forme with no mapped row stays `no-source` as a mapping gap.

Declined minor problems (3): the test covers only two formes (Kleavor pins the table-differs path, Bulbasaur the no-mapped-row path); the test hardcodes the group's `not-in-sources` state instead of reading `tables/mechanics.json` (it pins the code path for a given state); the "not proven present" wording versus `limitations.md:147` (the state is unchanged and the wording is factual).

## Checks

`bun run typecheck` clean. `bun test tests`: 1628 tests, 1616 pass, 12 skip, 0 fail. A full offline build is not possible: the cache lacks PokeAPI and Serebii.

Confirmation gates were skipped under the auto-mode override. The commit gate was answered by the master's brief. CI was not run: the master runs CI on the merged batch.
