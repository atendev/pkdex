---
type: task
blocked_by: [013-assemble-the-spec, 020-view-missing-fields, 026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Mark the missing values in today's data

## Question

Write a `no-source` marker wherever an `exceptions/absent-fields.json` entry now leaves a field out: forme `baseExperience`, `evYield`, `height` and `weight`, item `name` and `introducedIn`, and a Pokédex `introducedIn`. Type those fields `T | Missing`, copy the markers into index rows, and move every reader in the build and the client to `isMissing()`, presence checks and filters included. Gigantamax weight, text redactions, sprite gaps and the rebuild spec's own `null`s stay as they are. Add `gaps.md` rows for the holes that have none. Read [spec.md](../spec.md) section 3.1 and 10.3, and [Settle which fields a view may be missing](./020-view-missing-fields.md).

## Handoff

Thread 1 of the wfm-all-generations-039-1796511338 child. Branch `t3/mark-todays-holes`, SHA in the final report (a `wip:` commit). Audit round: 0 (no council yet). Repo rules: `[skip ci]`, no Co-Authored-By, Edit tool only (thread 1 used one python script and one sed for `src/records.ts`; do not repeat).

**Done (all in the wip commit)**
- `src/records.ts`: Forme `weight|height|evYield|baseExperience` are `T | Missing`; `Item` no longer extends `Keyed` (own `id`, `name: string | Missing`, `sourceIds`) and has a required `introducedIn: Generation | Missing`; `Pokedex.introducedIn` required `| Missing`.
- Schemas (`scripts/schema/species|item|world.ts`) use `orMissing`. Builds (`species.ts`, `items.ts`, `pokedex.ts`) write `marker('no-source')` where the value was `undefined`; Gigantamax weight stays left out. Absence checks and exceptions are unchanged.
- `SNAPSHOT_MARKER_RECORDS = { pokedexes: 'Pokedex' }` in `scripts/checks/history.ts`.
- Readers: `scripts/presence/build.ts` and `scripts/checks/presence.ts` use `isMissing`; `src/filters.ts` (`Plain<V>` type, `matchField` gives a marker only `{ not }`); `src/dex.ts` `ItemRow`.
- Tests updated: items, pokedex, species, golden `tests/golden/items.json`. `bun run docs:schema` and `bun run api-report` were run.

**Left, in order**
1. `bun test tests`: 5 failures remain, all full-pipeline fixture builds (`tests/gate/pipeline.test.ts` "byte-identical", curated renames x2, text redactions, one unnamed). Each fails with "Validation failed with 1 error(s)". Read the build report finding (likely `history:markers` on `items` since `items` is in HISTORY_OUTPUTS, or the pokedex golden/`checkGolden`, or `exceptions` stale/`absent-fields`). Fix it.
2. Add tests: filter test (marker matches only `{ not }`, `{ not: [] }` false), `checkSnapshotMarkers` with `pokedexes`, presence build leaves a marker `introducedIn` out of the roster entity, item index row copies the marker (`scripts/pipeline/layout.ts` `head()` already copies `name`).
3. Add `gaps.md` rows (`.plan/maps/all-generations/assets/gaps.md`): forme `baseExperience`/`evYield` for the Legends: Z-A megas (PokeAPI and @pkmn have none), forme `height`/`weight`, item Hopo Berry `name` and `introducedIn`, Oak's Parcel `introducedIn`, Pokédex `introducedIn` (national). Found by ticket 039, status confirmed.
4. Check the build report lists them (`collectMissing`), `bun run release fingerprint --check` (regenerate with `bun run release fingerprint` if the record shape changed; it will have), `bunx tsc --noEmit`. After `bun run build:fixtures`: `mv data/` to the scratchpad and `git checkout src/generated/encounters.ts`.
5. Council audit (full 3 seats, round 1 first against the ticket's Question and the `## Done when`-like checks), decision report to `.plan/maps/all-generations/assets/039-mark-todays-holes-report.md`, commit, push, PR against `wayfinder/all-generations-master`, link it, record the resolution in the ticket (delete this Handoff), run the Timing close, return DONE.

**Decisions so far**: `Item` inlines its head fields so `name` can be `string | Missing`; `introducedIn` becomes required (value or marker) on Item and Pokedex; the exceptions file still gates every marker (a marker with no entry fails); index `ItemRow` copies the marker and filters exclude `Missing` from their value types.
