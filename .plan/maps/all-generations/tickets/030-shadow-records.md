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

Branch `t3/shadow-moves-auto-mode-2`, code at `95a59c5`. No council round yet (next is 1).

**Done:** the `shadowMoves` source and fixtures; `scripts/build/shadow.ts` (`buildShadowMoves`: records, id assertion, accuracy and target majority checks) with 4 tests, not wired in. 1005 tests and tsc pass.

**Left, in order:**
1. Wire: `buildMoves` calls it before `redactions.assertNoStale`, fails on an ID collision, and drops the Shadow names from `rows` before `pokeapiNames`. Moves step in `steps.ts` (~136) adds `rawShadowMoves`, `rawMoveValues`, the target table. Remove both drops in `crosswalk/crosswalk.json` (type `shadow` ~1176, move predicate ~1366; keep the ability one).
2. `build/types.ts`: Shadow record, marker `damageTaken`, `sourceIds.pokeapi`.
3. Zod: `orMissing` plus a shadow refine in `schema/moves.ts`.
4. `records.ts` unions. Tooling reads only interfaces (`docs/records.ts` `parseRecords`) and looks up `Move`/`PokemonType` by name (schema pages, `schema/overlay.ts`, `checks/history.ts`, `mechanicTable.ts`, `manualFill.ts`, `release/diff.ts`). Suggested: `parseRecords` merges a union-of-interfaces alias into one doc under the alias name, so lookups keep working.
5. Skip Shadow moves in `moveOverlays.ts`. Type presence by group: `typePresentAt` callers, `SHADOW_GROUPS`; `damageTaken.shadow` markers in Colosseum and XD (`???` included; `NON_ATTACKING_TYPES`, `chartKeyFindings`). `checks/core.ts` ~92 skips Shadow.
6. Schema doc line, `gaps.md` rows, golden and history facts, `build:fixtures`, fingerprint `--check`.

**Read first:** spec 9.2 (line 222), then `scripts/build/shadow.ts`.
