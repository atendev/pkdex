# Ticket 159 decision report

| Decision | Options | Choice | By |
|---|---|---|---|
| How to read the pages | one request per title list page; 26 page entries like the BDSP pages | 26 entries `price-<item id>` in `BULBAPEDIA_PAGES`, each cached and pinned on its own | implementer |
| Page titles | derive from `tables/drop-materials.json`; fixed list | fixed list in `bulbapediaPrices.ts`, held to the table's ids by a test (Apricorn (item), straight apostrophe in King's Leaf) | implementer |
| How the price reaches the item | extend `BuySource` with a sell price; a separate fill | a `fills` argument of `buildItemHistory`, used only where the group has no PokeAPI row and no raw table price | implementer |
| Where the 4x guard runs | in the extractor; over the extracts on every build | over the extracts, so a cached or fixture extract is checked too | implementer |
| `@source` of `Item.price` | keep `pokeapi`; add Bulbapedia | `pokeapi > bulbapedia` | implementer |
| Fixture | re-trim from a full cache; add the 26 extracts | added the 26 extracts, read live through the repo's requester (26 titles, 5 s apart); values and revision ids match the ticket 140 research | implementer |
| Held shell command | run it; skip it and edit file by file | skip | user |

## Audit

Two seats (claude, gemini). GPT skipped: Copilot had 17 credits left.

- Round 1: claude APPROVE 8, gemini DISAPPROVE 6. Fixed: `api/pkdex.d.ts` had been generated against fixture-build output in `src/generated/encounters.ts`; the full suite had not been rerun on the final tree; only one material was checked for having no price elsewhere.
- Declined (claude, minor): the gap row's status stays `reported`, as it is for other one-source values.
- Round 2: claude APPROVE 8, gemini APPROVE 9. Declined (claude, minor): it could not check the Sootfoot Root expectation from the changed hunks; the fixture extract is buy 300, sell 75 at revision 4468554 and the test passes.

Final tree: 1701 tests pass, 11 skip (real-build tests with no data/ directory), type check and docs check clean. Skipped gates: requirements and implementation notes confirmation (auto mode).
