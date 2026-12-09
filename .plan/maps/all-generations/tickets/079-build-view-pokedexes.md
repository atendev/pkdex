---
type: task
blocked_by: [071-view-uncovered-calls]
claimed_by: wfm-all-generations-master-1796781429
assets: [../assets/071-view-uncovered-calls-report.md, ../assets/079-build-view-pokedexes-report.md]
---

# Build the view Pokédex calls

## Question

Build what [Settle how a view answers Pokédex, location and catalog calls](./071-view-uncovered-calls.md) decided: the view Pokédex namespace (typed like the other view lookups, plus `forSpecies`), the build check that fails on a `future` species in a group's own dex, the report line for `absent` entries, unit tests for the DLC, `no-dex` and `not-in-sources` cases, and the spec section 11 and View docs changes.

## Answer

Built as [071](./071-view-uncovered-calls.md) decided. A view's `pokedexes` is typed `ViewPokedexesNamespace` (`src/dex.ts`, built in `src/viewEntities.ts`): `get`, `list`, `bySource` and `forSpecies` answer for the group, and a future species gets `[]` from `forSpecies`. The view reads a regional dex record only to tell `future` from `unknown`, because index rows hold no `introducedIn`.

`scripts/checks/pokedex.ts` runs in the gate: `pokedex:future-entry` fails the build and `pokedex:absent-entry` reports species with every forme absent. The full build has no future entry and one absent line, 23 species in `champions`. Spec section 11, README, CHANGELOG and the API report are updated.

**Excluded:** changing the plain dex's `forSpecies`. Its doc says `national` comes first, but the built index is in dex ID order.

Council APPROVE at round 3 (claude 8, gemini 9, gpt 9). Report: [079-build-view-pokedexes-report.md](../assets/079-build-view-pokedexes-report.md).

Timing: wall 17m, active 15m, user 0s, wait 1m, blocked 0s | setup 41s, implement 6m, audit 7m (3 rounds), fix 1m | tools 127 (8 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 157k | cost $3.67 sonnet-5-5 + $0.02 haiku-5-5
