---
type: task
blocked_by: []
claimed_by:
assets: [../assets/batch-d-report.md, ../assets/source-checklist-2026-12-10.md]
---

# Read the encounter and held item web sources

## Question

Batch D of [the source checklist](../assets/source-checklist-2026-12-10.md), rows D1 to D3 and D5. Do pokemondb's Paldea location pages, Serebii's BDSP route pages, Serebii's BDSP and Scarlet/Violet wild held item lists and the Hematite and PowerPyx pages hold up, may pkdex read them, and what do they fill? (The zone lists of D4 are [ticket 108](./108-wild-zone-record.md).)

## Answer

One source was extended and four were not used or not added.

- **Serebii wild held items (D3).** Added to the `serebii` source (`community-compiled`, `updates: manual`, numbers only): 179 rows each for Brilliant Diamond and Shining Pearl (162 species) and 40 each for Scarlet and Violet. Those four games are now `present` for `heldItemCoverage`. The BDSP list's structure matches PKHeX's `personal_bdsp` item slots (50% and 5%), except 10 species the page gives 90% for, which are left out with Oricorio of the Scarlet and Violet list. `leek` maps to PokeAPI's `stick`. Scarlet and Violet have no second check. Details in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-10-encounters-and-held-items-batch-d).
- **pokemondb (D1).** Not used. Its about page answers "In general, no" to reusing its content. No data page fetched.
- **Serebii BDSP routes (D2).** Sampled (7 pages), not added. 387 of 387 sampled rows lie in PKHeX's BD and SP ranges. Full records are possible, but a game cannot have encounter rows and wild level rows, rows need a PokeAPI area join, and a full pull is about 75 pages. The user decided to do nothing for now. Four options are in the ADR and the report.
- **Hematite sheet and PowerPyx (D5).** Not used. The sheet's readable tab is notes, its area mapping is a fan theory and its data is PKHeX's. PowerPyx's terms forbid copying without permission, and it is 243 pages.

Fixture build `no-source`: 10,085 before and after (held items are rows, not markers). `heldItemCoverage`: `present` 27 to 31, `not-in-sources` 20 to 16.

Details, counts and open decisions are in [the report](../assets/batch-d-report.md).
