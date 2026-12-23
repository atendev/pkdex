# Ticket 154: How fractional encounter rates ship

Branch `t3/fractional-encounter-rates-auto-mode`, cut from `wayfinder/all-generations-master` at 359bee1. Read by the master only.

## Decisions

The main thread wrote each question and recommendation. The grilling subagent (sonnet, two rounds) decided.

| # | Question | Options | Choice | Decided by |
| --- | --- | --- | --- | --- |
| 1 | Does a fractional rate ship? | as printed; rounded; left out | as printed. With the half percents each tree's table, "None" row included, adds up to exactly 100, so rounding would invent values | grilling subagent, as recommended |
| 2 | In what form? | one number in percent; numerator and denominator; permille integers; a second field | one number in percent. The public type is already `number`, and a half is exact in binary | grilling subagent, as recommended |
| 3 | What does the schema allow? | any number; multiples of 0.5; one decimal place | multiples of 0.5. Sums stay exact, and a rounded print such as 14.3 cannot ship unnoticed | grilling subagent, as recommended |
| 4 | Where is it read? | `bdspEncounters.ts`, from the extract's `other` cell; the extractor, with a version bump and a new request | `bdspEncounters.ts`. No request to Bulbapedia, no fixture change | grilling subagent, as recommended |
| 5 | PokeAPI's integer check on rarity | keep; loosen | keep | grilling subagent, as recommended |
| 6 | Which rows ship? | the four Honey Tree rows; more | the four, in 21 areas and both games (168 rows), after the PKHeX check. None failed it | grilling subagent, as recommended |
| 7 | ADR or glossary change? | new ADR; amend | amend the BDSP part of ADR 0005, limitations, coverage notes, changelog and the `rate` doc comment. `CONTEXT.md` unchanged | grilling subagent, as recommended |
| 8 | Which pages may hold a half percent? | every page; the Honey Tree only | every page. The subagent first limited it to the Honey Tree, then withdrew that. Output is the same today | grilling subagent, round 2 |
| 9 | A positive bound in the schema | add; leave out | left out. The PokeAPI path accepts a rarity of 0. The subagent asked for the bound, then withdrew it | grilling subagent, round 2 |
| 10 | Proof of decision 1 | synthetic test; real fixtures | a test on the real Bulbapedia and PKHeX fixtures: 90 and 91 per area and game, which is 100 less the "None" rows of 10 and 9 | grilling subagent, round 2 |

## Rows of the three earlier tickets

- Ticket 127: no mapped row was left out for its rate. The only other fractional percents on the 88 pages are seven 14.3% Rare Spawn rows in Icy Cave and Whiteout Cave, which have no pkdex area (ticket 147), so they stay out.
- Ticket 145: the "N/32" cells are the daily pick chance and already ship as a condition. Nothing to fill.
- Ticket 146: all four rows ship.

## Evidence

- Each tree area now holds 15 rows per game (was 11), 630 `honey-tree` rows for the two games (was 462), 168 of them at a half percent. Counted in the fixture build's `location-areas` and `indexes/forme-encounters`. No other rate in that build is fractional.
- `bun test tests`: 1666 pass, 12 skip, 0 fail. `tsc --noEmit` and `docs:check` clean. The fixture build passed its gate. No full network build was run.
- Not cross-checked: the rates are Bulbapedia's alone. PKHeX confirms species and levels only.

## Audit

Council, two-seat: round 1 APPROVE, claude 8, gemini 9. The gpt seat was skipped (Copilot credits 17, needs more than 20).

Declined minor problems:

- Test name "the real tables ship whole" could be read as whole percents (claude). It means complete tables, and the rest of the name gives the counts.
- "14.3 is a rounded print" is not shown in the diff (claude). The shipped docs do not say it; they give the missing area as the reason.
