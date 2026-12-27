# Decision report: Build Shadow moves and the Shadow type

Gate used: wayfinder-runner under wayfinder-master (commit without asking, no merge, no CI run). Audit: full three-seat council.

## Decisions

| Question | Choice | Who |
|---|---|---|
| README read `damageTaken.ground` off the `PokemonType` union | Narrow on `id !== 'shadow'` in the snippet; the union is what spec 9.2 asks for | implementer |
| What cites the new history facts (Bulbapedia returns HTTP 403 to automated fetches) | Cite spec 9.2 and Appendix A row 83, which record the PokeAPI values. No independent source confirms them | implementer |
| by-type check and the Shadow type | `mixedTypes` skips it explicitly, although `@pkmn` holds no Shadow move today | implementer |
| Mechanics reasons for Colosseum and XD | Name PokeAPI's per-move damage class | implementer |
| Gap rows (row 84) | Already present from an earlier ticket; added only "move number" to the Shadow move row | implementer |
| Move builder test fed all PokeAPI rows to `buildMoves` | Filter ids over 10000 in the test | implementer |

## Audit

Round 1, base f5e977d, head 3cfa872. Result: APPROVE. gpt 9, claude 8, gemini 8. Attempt 1 got no Gemini reply. Its waits returned within a minute and were misread as long runs, so it cancelled the seat early. In attempt 2, Gemini replied on the same audited state.

Declined (claude, minor): `buildMoves` runs the id-over-10000 assertion only through `buildShadowMoves`. The pipeline step always passes the Shadow input, and without it a row over 10000 still fails the crosswalk match, so the build cannot ship one.

Declined (gemini, minor): `TypeSchema` has no `id !== 'shadow'` refinement, so `AnyTypeSchema` could accept a Shadow record with a chart. The build creates the Shadow record only through `ShadowTypeSchema.parse`, and the golden `shadow` record pins its shape.

Declined (gemini, minor): `buildTypes` skips the Shadow type when PokeAPI has no `shadow` row. The `golden:types` gate then fails with "golden record \"shadow\" is missing from the build", so the build cannot ship without it.
