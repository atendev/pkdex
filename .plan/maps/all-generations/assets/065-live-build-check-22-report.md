# Decision report: Make the full data build pass check 22

Audit: council APPROVE, round 1, full mode. Claude 8, Gemini 8, GPT 9. No blocking problems.

## Decisions

All by the main thread, accepted by the council.

1. **Fix the cause or excuse the rows?** Excuse them in `exceptions/presence-unknown.json`, the path spec check 22 names. The cause is that Diamond-Pearl and Emerald have no `@pkmn` sub-mod, so they take the generation value, which lists these formes. Borrowing a learnset would have claimed them present. Reading PokeAPI's form introduction column needs a new query while PokeAPI rate limits, and it would not settle Deoxys.
2. **`unknown`, `present`, or a new `absent` state?** `unknown` for all four rows. `present` is not supported: PokeAPI puts spiky-eared Pichu's introduction in HeartGold/SoulSilver and gives Emerald learnset rows only for Speed Forme Deoxys. `absent` would change the exception file's contract, so it is a surfaced ticket.
3. **Fresh data or cache?** A cache whose entries were all fetched on 2026-12-07 04:xx UTC (the evening of 2026-12-06 local) by a sibling session, copied to the scratchpad. I did not refetch.
4. **Refresh `manifests/`?** No. The committed build manifest has no history or presence counts, and rewriting it would collide with parallel branches. Surfaced.
5. **New test?** No. Check 22 already has tests, and the change is data in an exception file.

## Verification

- Before: full offline build failed with the ticket's two errors.
- After: full build passed, 12,001 files, also against a copy of the committed manifests. No stale exceptions.
- Rosters: spiky-eared Pichu is `unknown` in Diamond-Pearl, absent in Platinum, present in HeartGold/SoulSilver. In Emerald, three Deoxys formes are `unknown` and Speed is present.
- `bun test --timeout 30000 tests` 1057 pass, 0 fail. Type check, fingerprint check and fixture build pass.

## Declined minor problems

- Claude: the Deoxys Attack and Defense reasons do not argue against their earlier introduction in FireRed/LeafGreen. Being introduced earlier does not show a forme exists in Emerald.
- Claude: the build used cached data. The cache was fetched that day.
- Claude: the seat did not rerun the tests. Not a defect in the work.
- Gemini: the new gap row says `reported` where the file's definition fits `confirmed`. [Write the final gap report](../tickets/014-final-gap-report.md) reconciles rows by hand.
- Gemini: the gap row includes spiky-eared Pichu although PokeAPI's CSV has its introduction. The row says the build does not read it.
