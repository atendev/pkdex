---
type: task
blocked_by: [026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md]
---

# Derive strict overlay schemas, toJsonSchemas() and history-facts.json

## Question

Derive the strict overlay schemas from the records, expose them through `toJsonSchemas()`, add `presence` to the output schemas, and write `tests/golden/history-facts.json` with a `buildTypeHistory` unit test. Split out of [Build the history core and type history](./026-history-core.md), which ran out of room after three threads. See its Answer and decision report for what shipped. Read [spec.md](../spec.md) sections 3, 4, 9.1, 10 and 12.

## Answer

Shipped (one handoff, two council rounds): `scripts/schema/overlay.ts` derives one strict, all-optional overlay schema per record (species, forme, move, ability, type, item) from the record schema, the `@history` tags and the places the type lists `Missing`; `toJsonSchemas()` returns `<entity>Overlay` for the six; the `history:schema` check parses every overlay in the gate. `markerPlaces` and `placed` moved to `scripts/history/places.ts`. `presence` already had an output schema and a test from 026. `tests/golden/history-facts.json` holds four hand-written, cited type-chart facts (Steel in gold-silver and heartgold-soulsilver, Fire in red-blue), checked through `applyOverlay` by `scripts/checks/historyFacts.ts` (error id `history:facts`) in the gate, with `tests/history/facts.test.ts`. The `buildTypeHistory` unit test already exists from 026.

Left for later: the other spec 12.4 seeds (Clefable, Gengar, `spa`/`spd`, Curse, Shadow Rush, Electirizer, Feebas, Leafeon, Alolan Raichu, Champions) wait for tickets 027 to 029 and 039. The Colosseum `damageTaken.shadow` seed is superseded by spec 12.2 ruling 11. The facts check skips a golden directory without the file.

Audit: council round 2 approved (claude 8, gemini 8, gpt 9). Round 1 had gemini disapprove (7) over a whole-field plus nested `Missing` derivation that threw; fixed by placing nested keys first. Report: [assets/052-derived-overlay-schemas-and-history-facts-report.md](../assets/052-derived-overlay-schemas-and-history-facts-report.md).

Timing: wall 25m, active 20m, user 0s, wait 4m, blocked 0s | implement 6m, audit 18m (2 rounds) | tools 120 (6 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $3.65 sonnet-5-5 + $0.01 haiku-5-5
