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
