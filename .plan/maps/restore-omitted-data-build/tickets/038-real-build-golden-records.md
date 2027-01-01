---
type: task
blocked_by: []
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T10:34:00Z
---

# Fix the five golden records a real build fails on

## Question

A full real-data build fails five golden records. It did so before batch 4 too (commit `fe329949`); see [ticket 005's report](../assets/005-contests-berries-report.md). Find why each differs and fix the data or the record.

Ticket 021 found a sixth, `team-aqua-hideout-area`. It also saw a live build stop on two page text checks and 10 unnumbered trainer battles; ticket 023 reports the build passes on its branch. Confirm that on the merged code.

## Done when

- [ ] A full real-data build passes every golden record.

## Answer

The six records were stale, and the data was right. A golden record is cut from the trimmed sources in `tests/fixtures/pipeline/`, and those predated later work, so a real build shipped more than the records held:

- `venusaur`: more Pokédex entries.
- `weakness-policy`, `macho-brace`, `antidote`, `flower-sweet`: more item text, and a price for `weakness-policy` and `antidote`.
- `team-aqua-hideout-area`: Alpha Sapphire water rows filled from PKHeX.

The fix takes `flavorText`, `itemFlavorText`, `itemPrices` and `pkhexwild` from a fresh `fixtures:trim`, and adds to `bulbapedia.json.gz` the golden items' `description-item` rows and the `catch-team-aqua-hideout`, `places-1` and `places-2` extracts (the last two in full, 100 pages each). A whole re-trim was left out because it moved dates and counts other tests pin. The PokeAPI-only encounter test now leaves the PKHeX rows out of its comparison.

A full build from the source cache passes validation, including every golden record, the two page text checks and the trainer numbering. One test still fails: the pack test, which [ticket 040](./040-release-test-gaps.md) covers.
