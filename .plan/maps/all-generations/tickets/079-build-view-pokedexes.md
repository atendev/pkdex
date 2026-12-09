---
type: task
blocked_by: [071-view-uncovered-calls]
claimed_by: wfm-all-generations-master-1796781429
assets: [../assets/071-view-uncovered-calls-report.md]
---

# Build the view Pokédex calls

## Question

Build what [Settle how a view answers Pokédex, location and catalog calls](./071-view-uncovered-calls.md) decided: the view Pokédex namespace (typed like the other view lookups, plus `forSpecies`), the build check that fails on a `future` species in a group's own dex, the report line for `absent` entries, unit tests for the DLC, `no-dex` and `not-in-sources` cases, and the spec section 11 and View docs changes.

## Handoff

Branch `t3/view-pokedex-calls-auto-mode`, wip commit `6c72233`. No council yet (round 0).

**Done:** view Pokédex namespace in `src/viewEntities.ts` (`get`, `list`, `bySource`, `forSpecies`), `ViewPokedexesNamespace` and View TSDoc in `src/dex.ts`, `src/view.ts` stops passing it through, tests at the end of `tests/client/view.test.ts` (written red first). `bun test tests/client`: 122 pass, 4 fail, 2 errors, from missing `typescript` and `zod` (no `node_modules` here).

**Left, in order:**
1. `bun install`, rerun tests, `bun run typecheck`, `bun run api-report`.
2. Build check, test first: new `scripts/checks/pokedex.ts`, called in `validate()` (`scripts/checks/gate.ts`, beside `checkEvolutionAbsence`) over `versionGroups`, `pokedexes`, `species`, `presence`. Error `pokedex:future-entry`: a group's own dex (national excluded) lists a species with numeric `introducedIn` above the group's generation. Report `pokedex:absent-entry`, one per group and dex: species whose formes are all `absent` via `presenceIn` (`src/evolutionStatus.ts`). Expect 23 `champions` entries on the cached full build (`.cache/sources` in the main checkout).
3. Spec section 11 (`../spec.md` line 264 on, "answers every call" amended; name locations, location areas, catalogs; mention both checks), README "Ask about a game" (line 119 says every call), CHANGELOG Unreleased.
4. Audit, decision report, timing close, `## Answer`.

**Surface:** plain `pokedexes.forSpecies` doc says `national` first (`src/dex.ts`), but `scripts/build/pokedex.ts` writes dex ID order. The view sorts national first; the plain dex is untouched (task ticket).

**Read first:** this section, ticket 071's `## Answer`, `git show 6c72233 -- src`.
