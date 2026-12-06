---
type: task
blocked_by: [013-assemble-the-spec, 022-bump-detector-fixes, 025-presence-rosters, 019-null-rule-and-governor-scopes, 020-view-missing-fields, 021-unknown-type-presence]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the history core and type history

## Question

Ship the first history and the missing marker. Add the `Missing` type and `isMissing()`, the fixed note sentences, the check that a marker sits only where a type lists `Missing`, `@history` and `@mechanic` tags, `history` on records, the pure `applyOverlay` in `src/`, derived overlay schemas, `scripts/checks/history.ts` with the marker rule and the failure on an `unknown` presence governor, per-view hooks, the overlay reference check, canonical and order checks, `history.<kind>` shrink counts, `golden --write`, `history-facts.json`, the marker bytes in the build report and the CI history fixture. Ship type `damageTaken` history and the `???` type with `lastGeneration`, its top-level chart and Curse's records ready for move history. Move `schemaVersion` to 2 and add the "Breaking (schema)" changelog heading with its test. Read [spec.md](../spec.md) section 3, 4, 9.1, 10 and 12, and [Settle which fields a view may be missing](./020-view-missing-fields.md).

## Answer

Shipped (three handoffs): `Missing`, `isMissing`, fixed notes, `@history` and `@mechanic` tags, `history` on records, pure `applyOverlay`, the `???` type and top-level chart, type `damageTaken` history, `golden --write`, and `scripts/checks/history.ts` with `history:keys`, `history:tags` (017 table), `history:markers` (per-view hook, places read from the record types), `history:hooks`, `history:canonical`, `history:order`, `history:overlay-reference` and `history:governor`, plus `history.<kind>` shrink counts. The report is [026-history-core-report.md](../assets/026-history-core-report.md).

Split into new tickets blocked by this one, because the master allowed no third handoff:
- Derive strict overlay schemas, `toJsonSchemas()` and `history-facts.json`.
- Add marker bytes to the build report and the CI history fixture.
- Move `schemaVersion` to 2 with the "Breaking (schema)" changelog heading and its test (blocked by the two above).

Timing: wall 27m, active 26m, user 12s, wait 0s, blocked 0s | implement 26m | tools 121 (7 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 149k | cost $4.86 sonnet-5-5

## Handoff

Fixer child, round 1, stopped at 150k context. Branch `t3/026-history-core-fix` from 70a0ed1. Baseline: `bunx tsc --noEmit` clean, `bun test tests` 838 pass, 11 skip, 0 fail. `scripts/.scratch/fb.ts` is an untracked helper that runs the fixture build and prints error findings (`bun run scripts/.scratch/fb.ts`); do not commit it, delete it at the end (the shell guard holds `rm`, so ask or leave it untracked). The shell guard held a heredoc python edit; the master said Skip, so edit files with Edit/Write only.

Done (WIP commit):
- `src/records.ts`: `@history` and `@mechanic` tags (017 table text) on every field of spec 4.1 that exists today (Forme types/baseStats/abilities/evYield, Species eggGroups, Move 18 fields, Ability 3, Item effect/shortEffect/fling/naturalGift) and `history?: History` on Forme, Species, Move, Ability, Item. No `Missing` unions added: markers for these fields belong to 027-029 and 039 (record types list top-level places, view types the overlay-only ones). `hiddenAbilityUnreleased` and `price` do not exist yet (028, 029 add them).
- `scripts/history/chart.ts`: `NON_ATTACKING_TYPES` (`unknown`, `stellar`, `shadow`).
- `scripts/build/types.ts`: `attackingTypes` uses it; `UNKNOWN_GENERATIONS`, `pkmnUnknownGenerations()`, `unknownTypeProblem(held)`; `buildTypes` throws on mismatch against `@pkmn/data` (finding 2). `scripts/history/compare.ts` takes its `???` generations from `UNKNOWN_TYPE` instead of `[2,3,4]`.

Known failure caused by the tagging: with Item.fling and naturalGift tagged, the fixture build fails 4 `history:governor` errors (colosseum, xd). Spec 4.2: Fling and Natural Gift have `introducedIn` 4, so Colosseum and XD read `future`, which wins over unknown. Fix in `checkOverlays`: skip the governor failure when the governing move row in `data.get('moves')` has `introducedIn` greater than the group's generation.

Still to do (all in scripts/checks/history.ts unless noted), plan decided:
1. Governor future fix above; test: a fixture where move `fling` is `unknown` in gold-silver (gen 2, `introducedIn` 4) passes and in a gen 4 group fails. The existing tagged-fixture test at tests/gate/history.test.ts:91 already proves the check can fail (finding 1).
2. Test for `unknownTypeProblem` (`[2,3,4]` ok, `[2,3]` and `[]` fail) and `pkmnUnknownGenerations()` equals `[2,3,4]` on the real Dex.
3. `markersIn` to return `{ path, value }`; `markerHook` also fails when `value.note !== NOTES[value.missing]` (import `NOTES` from scripts/history/markers.ts), so every marker in any overlay or snapshot is note-checked (finding 4). Test with a move overlay whose marker note is wrong.
4. `markerPlaces`: keys become dotted patterns with `*` segments (`Record<K, {x: T|Missing}>` gives `*.x`, plain `Record<K, T|Missing>` gives `*`, object type gives `x`); the hook matches a marker path of any length against them. Keep existing `markerPlaces` test results.
5. Markers in outputs outside `HISTORY_OUTPUTS` (pokedexes, natures, games, indexes): fail closed with `history:markers` (one finding per output, first path), through a `SNAPSHOT_MARKER_RECORDS` map that is empty today and that 033 and 039 extend (finding 7: skipping was by design only because no marker existed; spec 12.1 says a marker anywhere the type does not list Missing fails).
6. In the overlay loop: `positions` for `history:order` drop `-1` before comparing; replace `name()` with `{type, field}` pairs (`damageTaken.<k>`, `type`, `types`, `naturalGift.type`); call `conflicts.allows('...:presence:vg')` only when the entity is absent, so present entities never mark a conflict entry used (stale stays visible); overlay `damageTaken` keys must not be in `NON_ATTACKING_TYPES` and must equal the attacking types present in the group (types present by `introducedIn`/`lastGeneration`, minus non-attacking), and snapshot `damageTaken` keys must equal the attacking types present at generation 9; `history:null` for any `null` in a tagged field value (snapshot and overlay, deep); `none-in-this-game` only on a whole optional field the snapshot has, in overlays, never in the snapshot or nested (Appendix A rows 6 and 9). Run the snapshot checks also for rows with no `history`.
7. scripts/pipeline/build.ts:139: with `env.writeGolden`, validate first with `goldenDir: undefined`, write goldens only when no error finding, then continue (finding 8). Test in tests/gate (use the `fixtureBuild` harness in tests/gate/pipeline.test.ts with a temp root holding `tests/golden/types.json` and a broken nature step): a failing build leaves the golden file unchanged.
8. Tests to add: conflict-excuse test (an entry in `ExceptionSet('history-conflicts', ...)` with key `type:dark:presence:red-blue` excuses an absent-type overlay, and `stale()` still lists an entry for a present entity), `--write` refusal test for scripts/golden.ts (`main([])` exits 2 with usage; mock `process.exit`), tests for each new check above.
9. Surfaced tickets to write (type task, blocked by 026): "Fail the build on stale history-conflicts, presence-unknown and evolution-source-errors entries" (spec 12.1; build.ts:146 is report-only; fixture builds see real entries as stale, so it needs a decision on fixtures); "Add Missing unions for the marker places of Move, Forme, Species, Ability and Item records" is part of 027-029 and 039, so no new ticket, only a note. Declined minor: roster-less group passes silently and `species` is skipped in `history:overlay-reference` (no species roster exists; see 025); `buildTypeHistory` unit test stays with 052; `Record<TypeId, number|Missing>` on top-level `damageTaken` is consistent with spec 12.1 ("a marker at the places the types list"; 052 derives overlay schemas from the record types), so it stays.
10. Then: run `bunx tsc --noEmit`, `bun test tests` (expect 838 pass plus new), update this ticket's `## Answer` and `assets/026-history-core-report.md` (what changed vs the first resolution), run `council-audit` with `full-mode` on `git diff wayfinder/all-generations-master...`, fix up to five rounds, push without forcing, open a PR against `wayfinder/all-generations-master` if the repo uses PRs, and close timing per the wayfinder-runner skill.
