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

Round 1, base f5e977d, head 3cfa872. Result: STOPPED, no approval. gpt APPROVE 9, claude APPROVE 8, gemini no reply in two attempts (about 60 and 50 minutes, both cancelled).

Declined (claude seat, minor): `buildMoves` runs the id-over-10000 assertion only through `buildShadowMoves`. The pipeline step always passes the Shadow input, and without it a row over 10000 still fails the crosswalk match, so the build cannot ship one.
