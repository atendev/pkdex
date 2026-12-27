---
type: task
blocked_by: []
claimed_by:
assets: [../assets/103-hidden-slots-report.md, ../assets/hidden-slot-decode-check.py]
---

# Settle the hidden slot of the small and large Pumpkaboo and Gourgeist sizes and of Vivillon Fancy

## Question

[Ticket 102](./102-leftovers-tapu-version-shadow-chart.md) left three groups of formes open. The PKHeX table gives them a hidden slot in Generations 6 and 7 that `@pkmn` omits, and the build ships the table's slot with no `hiddenAbilityUnreleased` mark: the small and large Pumpkaboo and Gourgeist, and Vivillon Fancy (whose `tables/pkhex-formes.json` row is the species row). Did any game of `x-y`, `omega-ruby-alpha-sapphire`, `sun-moon` and `ultra-sun-ultra-moon` hand the slot out for these formes?

## Answer

**No, in every group. All 20 forme and group pairs are marked** through `exceptions/unreleased-hidden.json` (28 entries now, with the Tapus). The evidence is PKHeX at `cd20cbe`, read as numbers under [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md).

- **Pumpkaboo and Gourgeist, small (form 1) and large (form 2).** Their only wild slots are standard slots (Any12) at one location in X and Y, and none is a horde or Friend Safari slot, which are the only slots that may hold the hidden ability. The Friend Safari list holds Pumpkaboo once, as form 0. Neither Omega Ruby and Alpha Sapphire nor Sun, Moon, Ultra Sun and Ultra Moon has a Pumpkaboo or Gourgeist slot in any file. The 11 Pumpkaboo gifts are all form 3 (Super). PKHeX's egg rule gives a form 1 or 2 egg Any12. Gourgeist has no encounter, gift or egg of its own, so the Gourgeist conclusion is an inference from evolution.
- **Vivillon Fancy.** The personal table holds one Vivillon row, shared by all 20 patterns, so its slot is the species' and says nothing about Fancy. PKHeX allows a pattern above 17 only from a mystery gift that fixes the form. The Generation 6 gift database holds 12 Fancy gifts (form 18), all Any12, and the Generation 7 database holds no Vivillon. This rests on PKHeX alone.
- **Other Vivillon patterns** are appearances of `vivillon` and keep the species' slot (the X and Y Friend Safari Vivillon slot may hold it). Poké Ball is an appearance too and shares it, though its gifts are Any12 as well. Not changed.
- The eight stale conflict reasons for Omega Ruby and Alpha Sapphire and Ultra Sun and Ultra Moon now say the table wins. Spec rule 6 and the Tapu line beside it, `docs/limitations.md` and the changelog are updated, and the committed-file test and four history facts pin the entries.

Details, counts and lines are in [the report](../assets/103-hidden-slots-report.md).
