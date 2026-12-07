---
type: task
blocked_by: [013-assemble-the-spec, 027-move-history]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build Shadow moves and the Shadow type

## Question

Ship the 18 Shadow moves and the Shadow type, the `Move` and `PokemonType` unions, `tables/pokeapi-move-targets.json`, the removed drop predicates with the id-over-10000 assertion, the `no-source` markers at the top level of the Shadow records and at `damageTaken.shadow` in Colosseum and XD, the `by-type` exception and the Shadow history facts. Read [spec.md](../spec.md) section 3.1 and 9.2, and Appendix A section F.

## Handoff

Branch `t3/shadow-moves-auto-mode`, code at `fab6722`. No council round yet (next is 1).

**Done:** `PagedQuery.where`; `shadowMoves` source (`rawShadowMoves` seed, `RawShadowMove`); `typenames` on types; both fixtures. 1001 tests and tsc pass.

**Left, in order:**
1. Crosswalk: drop the `shadow` type drop and the move `id > 10000` drop; fail on any other id over 10000.
2. `build/moves.ts` (moves step also needs `rawShadowMoves`, `rawMoveValues`): ID from the English name, `sourceIds.pokeapi` only, `availability: past`, null accuracy `always` (majority check on shared moves), target via `tables/pokeapi-move-targets.json` (rows exist; add Gen 3 strict-majority check), `no-source` markers for the 11 fields.
3. `build/types.ts`: Shadow record with marker `damageTaken`.
4. Zod: `orMissing` plus a shadow refine. `src/records.ts` unions. Check the Missing places in `checks/history.ts` and the derived overlay schemas.
5. Presence by group, not generation, for the type: `typePresentAt` callers (`typeOverlays.ts`, `manualFill.ts`, `checks/history.ts`), `SHADOW_GROUPS`. In Colosseum and XD add `damageTaken.shadow` markers to other types, `???` included (`NON_ATTACKING_TYPES`, `chartKeyFindings`). `checks/core.ts` ~92 skips Shadow.
6. Schema doc line, `gaps.md` rows, golden and history facts, tests, `build:fixtures`, fingerprint `--check`. `mechanics.json` reasons already name the exception.

**Read first:** spec 9.2 and 3.1, Appendix A F (checks 77-84), then `build/moves.ts`, `build/types.ts`, `history/typeOverlays.ts`.
