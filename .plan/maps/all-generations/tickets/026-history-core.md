---
type: task
blocked_by: [013-assemble-the-spec, 022-bump-detector-fixes, 025-presence-rosters, 019-null-rule-and-governor-scopes, 020-view-missing-fields, 021-unknown-type-presence]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the history core and type history

## Question

Ship the first history and the missing marker. Add the `Missing` type and `isMissing()`, the fixed note sentences, the check that a marker sits only where a type lists `Missing`, `@history` and `@mechanic` tags, `history` on records, the pure `applyOverlay` in `src/`, derived overlay schemas, `scripts/checks/history.ts` with the marker rule and the failure on an `unknown` presence governor, per-view hooks, the overlay reference check, canonical and order checks, `history.<kind>` shrink counts, `golden --write`, `history-facts.json`, the marker bytes in the build report and the CI history fixture. Ship type `damageTaken` history and the `???` type with `lastGeneration`, its top-level chart and Curse's records ready for move history. Move `schemaVersion` to 2 and add the "Breaking (schema)" changelog heading with its test. Read [spec.md](../spec.md) section 3, 4, 9.1, 10 and 12, and [Settle which fields a view may be missing](./020-view-missing-fields.md).

## Handoff

Branch `t3/026-history-core-h1` (from `09d2781`), handoff 2 of 4 max. Audit round: 0 (no council yet). Tag `wfm-all-generations-026-1796511338`. Master said: if the rest needs more than two more handoffs, split it into new tickets.

Done (commits 2dbe3e1, then the `wip:` commit after it):
- `src/missing.ts`, `src/overlay.ts` (`applyOverlay`), `PokemonType` with `lastGeneration`, `history`, `@history`/`@mechanic` tags.
- `scripts/history/markers.ts` (`NOTES`, `marker()`, `MissingSchema`, `orMissing`), `TypeSchema` gains `lastGeneration` and `history` (`HistorySchema`, loose).
- `???` record in `scripts/build/types.ts` (`UNKNOWN_TYPE`); `checks/core.ts` expects 20 types, attackers exclude stellar and unknown.
- `scripts/history/typeOverlays.ts` `buildTypeHistory` and step `types-history` (types step now outputs `typeSnapshots`; `types` is final). Overlays write the whole `damageTaken`; missing key writes `no-source` marker.
- `scripts/golden.ts` (`bun run golden --write [--fixtures]`), `writeGolden` in `checks/golden.ts`, `BuildEnv.writeGolden`. Golden types fire/steel rewritten.
- Tests fixed: core.test, gate/pipeline.test (golden history stand-in). Suite green except `tests/client/real.test.ts` (fails only because an ignored `data/` dir from my fixture build exists; the master said not to delete it; run with `--path-ignore-patterns 'tests/client/real.test.ts'`).

Left, in order:
1. `scripts/docs/records.ts` reads `@history`/`@mechanic`; checks: tag present on history fields, 017 table, marker only where a type lists `Missing`, `unknown` presence governor fails, overlay-reference check (type present in group), `history:canonical`, `history:order`, per-view hooks (`snapshot-only`/`per-view`), all in `scripts/checks/history.ts` (has only `history:keys`), wired in `gate.ts`.
2. Derived strict overlay schemas (new `scripts/schema/overlay.ts`), `toJsonSchemas()`, `presence` `OUTPUT_SCHEMAS`; shrink `history.<kind>` in `countExtras`.
3. `tests/golden/history-facts.json` + gate/client test; build-report marker bytes; CI history fixture; `docs:schema` regenerate.
4. `SCHEMA_VERSION` 2 (`scripts/pipeline/build.ts`), `bun run generate`, "Breaking (schema)" changelog heading and test (`scripts/release/bump.ts`).

Gotchas: fixture builds and `bun test` regenerate `src/generated/encounters.ts` from partial data. Run `git checkout src/generated/encounters.ts` before `bun run api-report` and before commit. Fixture build to another dir via `bun run golden --write --fixtures` or a scratch `runBuild` with `--out` in the scratchpad.

Read first: this ticket, `scripts/history/typeOverlays.ts`, `scripts/checks/history.ts`, `scripts/checks/gate.ts`, `scripts/docs/records.ts`, spec 12.1 to 12.5.
