# Ticket 148: Arceus effortYield from PKHeX's table

## Decision

PKHeX's table is not enough to mark Legends: Arceus `effortYield` as `present`. The state stays `not-in-sources`. The Let's Go table (`gg`) yields effort points on all 809 species rows, Meltan and Melmetal (new in that game) included, yet Let's Go has no effort values (awakening values replace them). A yield in a PKHeX table shows what the file holds, not that the game uses the mechanic. Only Bulbapedia's statement that Arceus still adds effort values says so, and no build check reads it. The reason text and the docs now say this, and a test pins the Let's Go finding.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Is PKHeX's table enough for `present`? | proof from the 7 species new in Arceus (899-905) yielding in `la`; keep `not-in-sources` | Keep. The new-species proof was built first (check, `pkhex` source, plus guards in compare and formeOverlays) and the gemini seat disapproved it (6, blocking): the same argument holds for Let's Go, which has no effort values. Verified on the fixture: all 809 `gg` species rows yield. All code reverted. | main thread; council seat found it |
| 2 | Add a build check on Bulbapedia's Effort values page? | now; surface | Surface: it needs an extractor, a cache entry and a fixture for a new page. | main thread |
| 3 | Pin the finding? | none; test | Test in `tests/history/pkhex.test.ts`: every `gg` species row yields, Meltan and Melmetal included. | main thread |

## Audit

Council auto mode, two seats (gpt skipped: Copilot credits 18, at or under 20). Deslop found nothing beyond what the revert removed.

- Round 1 (on the `present` change): claude 8 APPROVE, gemini 6 DISAPPROVE (blocking: a table yield proves nothing, see decision 1). Accepted and fixed by the revert.
- Round 2 (on the keep-`not-in-sources` change): claude 8 APPROVE, gemini 8 APPROVE. APPROVE.

Declined or fixed minor problems: wording "every row" narrowed to "every species row" (fixed); round-1 JSDoc placement, moot after the revert; the audit diff was one assertion behind the working tree, fixed in the working tree.

## Checks

`bun run typecheck` clean. `bun test tests`: 1657 tests, 1645 pass, 12 skip, 0 fail. No full build: the cache lacks PokeAPI and Serebii.

Confirmation gates were skipped under the auto-mode override. CI was not run: the master runs CI on the merged batch.
