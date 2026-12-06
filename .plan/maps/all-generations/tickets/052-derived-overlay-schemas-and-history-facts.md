---
type: task
blocked_by: [026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md]
---

# Derive strict overlay schemas, toJsonSchemas() and history-facts.json

## Question

Derive the strict overlay schemas from the records, expose them through `toJsonSchemas()`, add `presence` to the output schemas, and write `tests/golden/history-facts.json` with a `buildTypeHistory` unit test. Split out of [Build the history core and type history](./026-history-core.md), which ran out of room after three threads. See its Answer and decision report for what shipped. Read [spec.md](../spec.md) sections 3, 4, 9.1, 10 and 12.

## Handoff

Branch `t3/derived-overlay-schemas-history-facts`, SHA `7009108` (plus this handoff commit). Audit round: 0 (no council run yet). Handoff 1, context hit 150k.

Done (committed):
- `scripts/schema/overlay.ts`: `deriveOverlaySchema` and `overlaySchemas()` build one strict, all-optional overlay zod schema per record (species, forme, move, ability, type, item) from the record schema, the `@history` tags and `markerPlaces`. A marker is allowed only at the places the type lists `Missing`, with codes by governor (`did-not-exist` needs a `field` or `part` scope, `none-in-this-game` an optional whole field). A `@history` tag on a field the schema lacks throws.
- `scripts/history/places.ts`: `markerPlaces`/`placed` moved out of `scripts/checks/history.ts` (still re-exported there).
- `toJsonSchemas()` now also returns `<entity>Overlay` for the six records.
- `history:schema` check (`checkOverlaySchemas`) in `checkHistory`, so the gate parses every overlay.
- Tests: `tests/schema/overlay.test.ts` (derivation, codes, snapshot of the type overlay JSON schema, `history:schema`), `tests/schema/schema.test.ts` updated. `tsc` clean, `bun test tests/schema tests/gate` pass.
- `presence` already had an `OUTPUT_SCHEMAS` entry and a test (026), nothing to add.

Left, in order:
1. `tests/golden/history-facts.json`: hand-written `{ kind, id, vg, path, expected, cite }`, cite never empty. Add `scripts/checks/historyFacts.ts` (zod-validate the file, resolve with `applyOverlay`, dotted path, `isDeepStrictEqual`, error id `history:facts`) and call it from `validate()` in `scripts/checks/gate.ts` beside `checkGolden` (read `join(goldenDir,'history-facts.json')`; missing record is an error). Only facts true today: golden `tests/golden/types.json` holds fire, steel, stellar. Candidates: steel gold-silver `damageTaken.dark` 0.5 and `.poison` 0, steel heartgold-soulsilver `damageTaken.ghost` 0.5 (snapshot 1), fire red-blue `damageTaken.ice` 1 (snapshot 0.5). The fixture build also holds the `unknown` (`???`) type (introducedIn 2, lastGeneration 4, neutral chart), so one fact on it is possible if it exists in the fixture build gate; check. Other spec 12.4 seeds wait for tickets 027 to 029 and 039 (move, species, item history); say so in the report. Colosseum `damageTaken.shadow` seed is superseded by spec 12.2 ruling 11 (Shadow type, not shipped).
2. Unit test `tests/history/facts.test.ts`: facts against golden `types.json` through `applyOverlay`, a failing fact, malformed file, empty cite. `tests/history/typeOverlays.test.ts` already tests `buildTypeHistory` (026); add a case if the audit wants more.
3. Run `bunx tsc --noEmit`, `bun test tests`, `bun run release fingerprint --check` (refresh with `bun run release fingerprint` if needed), `bun run docs:schema`/`api-report` if tests say stale, `bun run build:fixtures` (a `data/` from my run is still in the worktree, gitignored; the shell guard held `rm -r data`, so delete it with the Edit-free option the master allows or leave it).
4. Council audit, full three seats (claude, gemini, gpt), up to five rounds.
5. Decision report at `.plan/maps/all-generations/assets/052-derived-overlay-schemas-and-history-facts-report.md`, commit with work. Timing close, resolution in ticket (delete this section), commit with `[skip ci]`, push without force, open PR against `wayfinder/all-generations-master`, link it, return DONE.

Read first: `scripts/schema/overlay.ts`, `scripts/checks/history.ts` (`checkOverlaySchemas`), `scripts/checks/gate.ts`, `scripts/checks/golden.ts`.
