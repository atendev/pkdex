---
type: task
blocked_by: [013-assemble-the-spec, 027-move-history]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build Shadow moves and the Shadow type

## Question

Ship the 18 Shadow moves and the Shadow type, the `Move` and `PokemonType` unions, `tables/pokeapi-move-targets.json`, the removed drop predicates with the id-over-10000 assertion, the `no-source` markers at the top level of the Shadow records and at `damageTaken.shadow` in Colosseum and XD, the `by-type` exception and the Shadow history facts. Read [spec.md](../spec.md) section 3.1 and 9.2, and Appendix A section F.

## Handoff

Branch `t3/shadow-moves-auto-mode-3`, at its head. No council round yet (next is 1).

**Done:** the whole build is wired (records, Zod, unions, type presence, `damageTaken.shadow` markers, marker checks, golden types, schema pages, API report). `build:fixtures` passed and tsc passes. 975 tests passed, 9 failed before the docs regeneration.

**Left, in order:**
1. `bun test tests`: update old expectations (`types` tests expect 20 types and a dropped shadow row, now 21 with the record). Then check the determinism and gate "fresh fixture build" failures (a counts diff).
2. `bun run docs:check` fails "ts snippets typecheck", likely a snippet reading `Move`/`PokemonType` fields without narrowing.
3. Small tests: Shadow type record, `damageTaken.shadow` in Colosseum and XD only, `StandardTypeId` plus `shadow` equals the built type IDs.
4. Check spec 9.2's by-type line: both Colosseum and XD mechanics rows say in `reason` that Shadow moves take a per-move class, and the by-type check skips the Shadow type (grep `by-type`).
5. `gaps.md` rows, `tests/golden/history-facts.json` Shadow facts, `build:fixtures`, release fingerprint `--check`.
6. Council, timing close, report.

**Notes:** `parseRecords` renames `StandardMove`/`StandardType` docs to `Move`/`PokemonType`. Build-side `Move` stays the standard Zod type, so Shadow records are cast. After `build:fixtures`, move `data/` away and `git checkout src/generated/encounters.ts`.
