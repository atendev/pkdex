# Ticket 146: Honey Tree encounter rows

Branch `t3/146-honey-tree-rows-impl` (from `a605cff` of `t3/146-honey-tree-rows`, base `a9f54df`). Read by the master only.

## Requests to Bulbapedia

- One request for the Honey Tree page (revision 4571069), client name `pkdex-data-build`, 5 s pace. The page was already requested once by ticket 127, so it is the second request for that page. No other page requested.

## Decisions

| # | Question | Options | Choice | Who | Audit |
|---|----------|---------|--------|-----|-------|
| 1 | How is a Honey Tree encounter recorded? | `honey-tree` method rows; a new method; `gift` | `honey-tree` (PokeAPI's method) | main thread | approved |
| 2 | Where do the rows ship? | the 21 tree areas; one area; skip | the 21 tree areas (`bdsp-honey-tree` in `tables/bdsp-encounter-areas.json`) | main thread | approved |
| 3 | Normal tree or Munchlax tree? | ship one; ship both | both in every area: which tree is Munchlax is per save | main thread | approved |
| 4 | How are the Munchlax rows told apart? | new condition; PokeAPI `honey-tree-group-*`; separate method | new condition `honey-tree-munchlax` (additive); the groups are Gen IV's own split and the page gives no group | main thread | approved |
| 5 | "None" rows (dex 0) | ship; leave out | leave out (`Honey Tree row for no Pokémon`) | main thread | approved |
| 6 | Rates that are no whole percent (4 rows) | round; leave out | leave out, per decision 10 of ticket 127; follow-up surfaced | main thread | approved |
| 7 | How does the extractor tell the trees apart? | read `catch/div`; species table | read `catch/div` (`normal-tree`, `munchlax-tree`), page at version 2; unknown label is an error | main thread | approved |
| 8 | Tree label correction | `non-munchlax-tree` (Gen IV table label); `normal-tree` (Gen VIII) | `normal-tree`: the handoff's label was the Generation IV table's; `build:fixtures` failed validation with 9 errors until corrected | main thread | n/a |
| 9 | JSDoc of `EncounterCondition` ("verbatim from PokeAPI") | leave; say pkdex adds one | say it, in the generator and the three copies | gemini seat | fixed in round 2 |
| 10 | "Tables add up to 90" claim | keep; reword | reworded: the Munchlax table holds 91 in Pokémon and 9 in "None" | gemini seat | fixed in round 2 |
| 11 | Docs omitted `honey-tree` from the Shipped list and coverage note | leave; add | added | gemini seat | fixed in round 2 |

## Result

- 462 BDSP rows (21 areas x 22). Per game: normal tree 5 rows (Heracross, Wurmple, Silcoon or Cascoon, Burmy, Combee), Munchlax tree 6 (Aipom, Silcoon or Cascoon, Burmy, Combee, Cherubi, Munchlax). The fixture build holds 465 `honey-tree` rows in the area files (462 plus 3 PokeAPI Diamond, Pearl and Platinum rows). Build report: 2 rows left out as "Honey Tree row for no Pokémon" (the two "None" rows), 4 as "rate that is no whole percent".
- `bun test tests`: 1644 pass, 11 skip, 0 fail after the final change (the first full run had one failure from a wording slip in `tables/encounter-coverage.json`, fixed); `tsc --noEmit` and `docs:check` clean. `build:fixtures` leftovers cleaned (`data/` removed, `src/generated/encounters.ts` restored).
- Council: round 1 claude APPROVE 8, gemini APPROVE 8; round 2 claude APPROVE 8, gemini APPROVE 9. gpt skipped (Copilot credits 18).
- Declined minors: 1 (claude: the 462 count is asserted in the ticket, not shown in the diff; the arithmetic is in this report).

## Surfaced

- How fractional encounter rates ship (grilling): `rate` is an integer, so 4 Honey Tree rows, and others from tickets 127 and 145, are left out. Decide whether `rate` takes a decimal or a numerator.
