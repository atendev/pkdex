# Decision report: derived overlay schemas and history facts (ticket 052)

Built over two threads. Thread 1 ended at a context handoff after the overlay schemas. This thread finished the facts file, its gate check and the audit.

## Decisions

1. **Derive the overlay schema from the record schema, the `@history` tags and the `Missing` places.**
   - Options: hand-write six overlay schemas, or derive them.
   - Choice: derive (`scripts/schema/overlay.ts`). One strict, all-optional zod schema per record. A marker is allowed only where the type lists `Missing`. A `@history` tag on a field the schema lacks throws.
   - By: main thread (thread 1). Audit: approved, see below.
2. **Move `markerPlaces` and `placed` into `scripts/history/places.ts`.** The overlay derivation and the history check share them. `scripts/checks/history.ts` re-exports them.
3. **`toJsonSchemas()` returns `<entity>Overlay` for six records.** `presence` already had an output schema and a test from ticket 026, so nothing was added for it.
4. **Gate the overlays with `history:schema`.** `checkOverlaySchemas` runs in `checkHistory` and parses every overlay.
5. **Facts file shape.** `tests/golden/history-facts.json` is an array of `{ kind, id, vg, path, expected, cite }`. `cite` is validated non-empty. An empty `vg` reads the snapshot. A strict zod schema rejects extra keys.
6. **Which facts to seed.**
   - Options: all spec 12.4 seeds, or only those that hold today.
   - Choice: four type-chart facts that the golden `types.json` proves (Steel in gold-silver takes 0.5 from Dark and 0 from Poison, Steel in heartgold-soulsilver takes 0.5 from Ghost, Fire in red-blue takes 1 from Ice). Each cites Bulbapedia's type pages.
   - Not seeded: Clefable, Gengar, `spa`/`spd`, Curse, Shadow Rush, Electirizer, Feebas, Leafeon, Alolan Raichu and Champions wait for tickets 027 to 029 and 039 (move, species, item history). The Colosseum `damageTaken.shadow` seed is superseded by spec 12.2 ruling 11 (no Shadow type ships). The `???` type fact was left out: the golden file does not hold it, and a fact must be checkable against the golden records.
7. **Facts check.** `scripts/checks/historyFacts.ts` resolves each fact through `applyOverlay`, walks the dotted path and compares with `isDeepStrictEqual`. Error id `history:facts`. An unknown kind or a record missing from the build is an error. The gate calls it beside `checkGolden`, under the same condition (species and formes present, `goldenDir` set). A golden directory without the file is skipped, as for the other golden files.
8. **`history-facts` counts as a unit-tested golden file** in `tests/gate/pipeline.test.ts`, with a gate-level test that the fixture build holds every fact.
9. **`buildTypeHistory` unit test.** `tests/history/typeOverlays.test.ts` (ticket 026) already covers it; no case added.

## Audit

Full three seats (claude haiku, gemini-4-neon, gpt via Copilot). The first Gemini run hung and was cancelled; its retry replied.

- Round 1: claude 8 APPROVE, gpt 9 APPROVE, gemini 7 DISAPPROVE.
  - Blocking (gemini): a field that lists `Missing` as a whole and below failed to derive, because the whole-field union was placed before the nested places. Fixed: nested places go first, with a new test.
  - Fixed minor: the records path in `overlay.ts` used `URL.pathname` (now `fileURLToPath`, claude). The facts check now rejects an unknown version group and handles a null table or prototype key (gemini).
  - Rebutted minor (gemini): `checkHistory` does not pass `records` to `checkOverlaySchemas`. The schemas derive from the real `src/records.ts`; `records` is a test seam with partial interfaces, and passing it threw `unknown interface Species` in two tests (tried, reverted).
  - Declined minor (claude): facts check runs only with species and formes in the build, the same condition as `checkGolden`. Temp dirs in `facts.test.ts` are never removed (OS temp, no effect).
- Round 2 (all three, on the changed hunks): claude 8, gemini 8, gpt 9, all APPROVE.
  - Declined minor (gemini): a base schema already wrapped in a whole-field `Missing` union, or ancestor and descendant places together, would still throw in `place()`. No record has either today, and a throw is loud.
  - Declined minor (claude): the version-group check is skipped when `versionGroups` is not an array. The build always holds an array.

## Checks run

`bunx tsc --noEmit` clean, `bun test tests` 877+ pass, `bun run release fingerprint --check` current, `bun run build:fixtures` writes the data.
