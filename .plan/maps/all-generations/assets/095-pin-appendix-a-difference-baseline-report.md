# Decision report: Pin the unit of the Appendix A difference baseline

Ticket 095. Branch `t3/pin-appendix-a-diff-baseline`. Repo's own gates used: none beyond the wayfinder runner's council audit (no repo `workflow.md` loop applies).

## Decisions

1. **Which unit does the baseline use?** Options: distinct records; (record, generation) pairs with no existence filter; pairs filtered by existence on both sides; changes between consecutive generations; (record, generation) pairs for Gens 1 to 8 where the record exists in the generation and the value differs from Gen 9. Choice: the last. Made by the implementer, because it alone reproduces egg groups 44, types 85, target 38, priority 37 and Fling 3 exactly (the others give 84/132/65/12 on those rows). The original scripts are lost, so the pin is recovered by fit, not recorded fact. Stated as such in spec row 95.
2. **Is the unit identical across `@pkmn` versions?** Ran 0.10.11, 0.10.15 and 0.11.2: identical counts, so the "re-run on 0.10.15" note needs no new numbers. Implementer.
3. **Flags (404 vs 321) and move type (116 vs 132).** Not recovered; the spec says so rather than guessing a filter. Implementer.
4. **Item price.** The baseline's 291 is PokeAPI `itemprice` rows per (item, version group) for 24 items, not generations; reproduced by `095-baseline-item-price.cjs`. Implementer, after claude seat round 2 found the unit asserted without evidence.
5. **Reconcile with the Changes column, or record why they differ?** Chose to record why: Changes counts transitions between consecutive groups in release order over all 32 groups, counts marker transitions (move power 897 of 1,059), and mixes generations (323 cross-generation). No conversion exists. The report column gains no per-generation view, because the report does not carry group generations. Implementer.
6. **Report text.** `historyReport.ts:153` no longer says to compare Changes with Appendix A; it says they differ, notes markers count and that item price counts rows. Implementer, after gpt seat round 1 found the old sentence misleading.

## Audit

- Round 1 (earlier thread): claude 7 DISAPPROVE (spec overstated the pin, run output absent), gpt 6 DISAPPROVE (item price sentence misled), gemini no reply. Fixed.
- Round 2: gpt 9 APPROVE; claude 7 DISAPPROVE (item price unit asserted, blocking) fixed with a script and recorded output; gemini no reply after about 13 minutes, cancelled (same seat also gave none in round 1; its quota passed the auto-mode check, so the failure is the seat, not the budget).
- Round 3: claude 8 APPROVE.
- Gate: gpt 9, claude 8, no blocking problem open, gemini skipped (no reply twice). The master's brief allows cancelling a silent seat and noting it.

## Minor problems declined

- Natural Gift gap (shipped 262 vs baseline 171) not traced: out of scope; stated in the asset.
- Rival-unit counts (84, 132, 65) have no recorded script output: the rejected units were trial runs; the surviving rule's output and the three-version identity are recorded.
- Flags and move type not recovered: lost scripts, disclosed in spec row 95.
