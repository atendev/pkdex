# 026 history core: decision report

Branch `t3/026-history-core-h2` (from `t3/026-history-core-h1` at `e913f1f`). Auto mode, handoff 2. Audit: single-seat council (sonnet), round 1 DISAPPROVE 7, round 2 below.

| Decision | Options | Choice | By |
|---|---|---|---|
| Split the scope | Take a third handoff, or split the leftovers | Split into three tickets (below); the master allowed no third handoff | main thread |
| Marker places | Hand list of places, or read the `Missing` places from `src/records.ts` types | Read the types: whole field when the top-level union lists `Missing`, one nested level for `Record<K, V \| Missing>` or `{ key?: T \| Missing }` | main thread |
| `damageTaken` type | Add a view type, or list `Missing` on the record type | `Record<TypeId, number \| Missing>` on the record, since no view types exist yet; schema uses `orMissing`; core check still rejects a top-level marker | main thread |
| 017 table | Free tags, or one table in `scripts/history/mechanicTable.ts` | Table; a tagged field must match its row, an untagged row waits for tickets 027 to 029 | main thread |
| Marker check shape | Standalone pass, or a per-view hook | A `per-view` hook run through `runViewHooks`; a hook declaring neither scope fails | main thread |
| Overlay reference | Roster only, or roster plus named types | Entity must be present or unknown (types by `introducedIn`/`lastGeneration`), named types must exist and be present, excused by `history-conflicts.json` key `<kind>:<id>:presence\|<field>:<vg>` | main thread |
| `unknown` governor | Fail on any unknown, or only named governors | `PRESENCE_GOVERNORS` (Fling, Natural Gift) fire once their field is tagged `@history` | main thread |
| Shrink counts | Per kind overlays | `history.<kind>` = overlays per kind, merged into the manifest entities | main thread |

Audit round 1 problems: blocking (no test for `golden --write`) fixed with `tests/gate/golden-write.test.ts`; missing-type skip and the comma regex fixed. Declined minor: untagged Fling/Natural Gift (waits for tickets 027 to 029), no species roster or no-roster groups (nothing to check against), no unit test for `buildTypeHistory` (goes with the history-facts ticket).

Spec gaps left by the split: derived strict overlay schemas and `toJsonSchemas()`, `history-facts.json`, build-report marker bytes, CI history fixture, `schemaVersion` 2 and the "Breaking (schema)" heading.

## Fix round (council disapproved the first resolution)

Branch `t3/026-history-core-fix-h1`. All three council seats disapproved; every finding below was fixed or declined with a reason.

| Finding | Change |
|---|---|
| `history:governor` inert on real records | Item.fling and naturalGift (and the other spec 4.1 fields that exist) tagged `@history` and `@mechanic` in `src/records.ts`; the check skips groups before the governing move's `introducedIn`, so Colosseum and XD read `future` |
| `???` range hard-coded | One `UNKNOWN_TYPE` constant; `buildTypes` throws when `@pkmn/data` disagrees; tested on the real Dex |
| Fixed note only on top-level places | Any marker in a snapshot or overlay must carry its code's fixed note |
| Marker places one level deep | Dotted patterns with `*` segments read from `Record`, object, array and union types at any depth |
| Overlay references | `damageTaken` keys reject non-attacking types (`unknown`, `stellar`, `shadow`) and must cover every attacking type present; snapshot chart keys on generation 9; named types now include `types` and `naturalGift.type` |
| Nulls and `none-in-this-game` | `history:null` fails any null in a history field; `none-in-this-game` is refused in snapshots and below a field, and on an overlay needs an optional snapshot field |
| Conflict entries | `presence` is excused (and marked used) only for an absent entity, so stale entries stay visible |
| Outputs outside the history outputs | A marker there fails closed with `history:markers` through the empty `SNAPSHOT_MARKER_RECORDS`; 033 and 039 extend it |
| `history:order` | Unknown overlay fields between known ones no longer hide a mis-ordered pair |
| `golden --write` | Validates first; golden files change only when no other check fails |

Tests added: `???` cross-check, nested places, notes, `none-in-this-game`, snapshot markers, chart keys, nulls, governor `future`, conflict excuses (present and absent), `golden` refusal and failing-build rewrite, `buildTypeHistory`.

Declined minor: a roster-less group passes silently and `species` has no roster to check against (025 builds none); `Record<TypeId, number | Missing>` on the top-level `damageTaken` stays (spec 12.1 lists the marker at the places the type lists, and 052 derives overlay schemas from it). Marker places in the Move, Forme, Species, Ability and Item record types belong to 027 to 029 and 039.

Surfaced: fail the build on stale `history-conflicts`, `presence-unknown` and `evolution-source-errors` entries (`build.ts` reports them only; fixture builds see the real entries as stale, so it needs a decision on fixtures).

Verification on the fixed branch: `bunx tsc --noEmit` clean; `bun test tests` 860 pass, 0 fail (the 4 governor fixture builds, docs and API report checks pass again after `bun run docs:schema` and `bun run api-report`). The `docs:check` snippet typecheck needs a built `dist/`, which this checkout does not hold.

Audit round 1 (council, all three seats): gpt 9, claude 8, gemini 8, all APPROVE. Fixed: object-type places now read quoted keys such as Forme.abilities `'0'` and `Readonly<...>`; `none-in-this-game` ignores an explicit `undefined` snapshot value. Declined minors: the double validate under `--write` costs gate time only on a golden rewrite; the governor lookup is typed to moves (`PRESENCE_GOVERNORS` allows only `kind: 'moves'`); the tag strings match the 017 table because `history:tags` runs on the real records in tests.
