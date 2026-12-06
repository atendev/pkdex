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

Branch `t3/026-history-core`, handoff 1 of 4 max. Audit round: 0 (no council yet). Tag `wfm-all-generations-026-1796511338`.

Done (commit 2dbe3e1, 817 tests pass, `bunx tsc --noEmit` clean, api/ and docs/schema/type.md regenerated):
- `src/missing.ts` (`Missing`, `MissingCode`, `isMissing`), `src/overlay.ts` (`History`, `Overlay`, pure `applyOverlay`), exports in `src/exports.ts`, `tests/client/overlay.test.ts`.
- `PokemonType` in `src/records.ts` gained `lastGeneration?`, `history?`, and `@history` plus `@mechanic presence:type keys` on `damageTaken`. Tag grammar chosen: `@mechanic none` or `@mechanic <mechanics key | presence:<kind>> <field|part|shape|values|keys>`.

Left, in order:
1. Build zod: `TypeSchema` (`scripts/schema/moves.ts`) gains `lastGeneration`, `history`; marker schema and the fixed note sentences (new `scripts/history/markers.ts`).
2. `???` record in `scripts/build/types.ts` (ID `unknown`, `introducedIn` 2, `lastGeneration` 4, `sourceIds.pokeapi` "unknown", neutral chart over the 18 attackers); `scripts/checks/core.ts` expects 19 types and a Stellar-less key set, so update it; Shadow type stays out (ticket 030).
3. Overlay builder for types from `historyValues.types` (`scripts/history/compare.ts` already resolves per vg) plus type presence (`introducedIn`, `lastGeneration`); write `history` into `types.json`; drop absent attackers' keys (strips Fairy leak). Curse: leave ready for ticket 027.
4. `scripts/docs/records.ts` reads `@history`/`@mechanic`; checks 3, 4 (tag present, 017 table), marker-only-where-`Missing` check, `unknown` governor fails, overlay-reference check, `history:canonical`, `history:order`, per-view hooks declaring `snapshot-only` or `per-view` (extend `scripts/checks/history.ts`, which has only `history:keys`).
5. Derived overlay schemas, `toJsonSchemas()`, `presence` `OUTPUT_SCHEMAS` entry; shrink `history.<kind>`; `golden --write`; `tests/golden/history-facts.json`; build-report marker bytes; CI history fixture.
6. `SCHEMA_VERSION` 1 to 2 (`scripts/pipeline/build.ts`, rerun `bun run generate`), "Breaking (schema)" changelog heading plus test (`scripts/release/bump.ts`).
7. `docs:check` fails here only because `dist/` is absent; ignore it.

Read first: this ticket, spec 3.1, 9.1, 12.1, `scripts/history/compare.ts` (types section), `scripts/pipeline/steps.ts` (history step, OUTPUT_FILES), `scripts/build/types.ts`.
