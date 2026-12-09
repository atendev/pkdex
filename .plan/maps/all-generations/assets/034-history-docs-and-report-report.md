# Decision report: finish history docs and the build report

Ticket 034. Branch `t3/history-docs-and-report-3`. Audit verdict: pending (see the resolution in the ticket).

## What shipped

- Generated History sections on the species, forme, move, ability, item and type pages, and the `presence` and `overlay` reference pages (`scripts/docs/historyPages.ts`, `scripts/docs/schema.ts`).
- `docs/limitations.md`: the "no per-generation values" line is gone, and a `## Side-game inferred fields` section holds a generated table (`tables/side-game-fields.json`, region `side-game-fields`, generator `scripts/docs/sideGameFields.ts`).
- Build report: a `## History and presence` section (`scripts/pipeline/historyReport.ts`) with overlay counts per kind and per group, difference counts per field, presence counts per group and kind, the ten largest history files, and the not-in-sources presence and mechanics cells. Marker bytes and every missing value were already in the report.
- `docs:check` coverage: lint rules (`@history` needs `@mechanic`, the `history` map is `@source derived`), History section, presence and overlay page tests, `pageInterfaces` over `Record<string, X>`.

## Decisions

| # | Question | Options | Choice | By | Audit |
|---|---|---|---|---|---|
| 1 | Where does the side-game table get its data, given the build cannot read `.plan/`? | Compute from `PKMN_MODS` in the docs script; check in a table written from a build | A checked-in `tables/side-game-fields.json` written by `scripts/docs/sideGameFields.ts --data <build>`; the region renderer reads the table | implementer | pending |
| 2 | Which fields count as inferred? | Fields absent from a group's `granularity`, over every key any group has; or over every documented `@history` field | The universe is every documented `@history` field as `<kind>.<field>` plus each presence kind, plus any key a group has. Inferred = universe minus the group's own keys | implementer | pending |
| 3 | Which groups are side games? | Seven from CONTEXT.md; add Mega Dimension | The seven. The section text says Mega Dimension, a DLC group of Legends: Z-A, follows the same rule | implementer | pending |
| 4 | Where do `SideGameFields` and `inferredFields` live? | In the generator module; in `regions.ts` | In `regions.ts`, because the region gate copies `regions.ts` alone into a temp tree and a sibling import breaks it (two gate tests failed on this) | implementer | pending |
| 5 | How is "difference count" defined for the report? | Overlays that hold a field; distinct records; value changes between consecutive groups | All three: Overlays, Records and Changes (the effective value differs from the previous group in release order, summed over records). Changes is the figure that compares with Appendix A | implementer | pending |
| 6 | How are the largest history files found? | Parse every file; match `"history":` in the written content | Match `"history":` in the content of the layout's files, largest ten by bytes, ties by path | implementer | pending |
| 7 | Where do the not-in-sources cells go? | In the Missing values section; in a new section | Under `### Not in the sources` in the new History and presence section, so the Missing values renderer stays as it was | implementer | pending |
| 8 | How is the report tested through the real gate? | Unit test only; also the CI history fixture build | Both: `tests/pipeline/historyReport.test.ts` (pure) and a case in `tests/history/ciFixture.test.ts` that checks the report's counts against the gate's `history.<kind>` counts and the written files' bytes | implementer | pending |

Minor problems declined: none yet.

## Measured on a full local build

Command: `bun run scripts/index.ts --out <scratch>/data --cache <scratch>/cache --allow-shrink` (offline cache, 34 s on the rebuild).

- Tree: 12,002 files, 72,696,437 bytes. Both budgets hold (100,000,000 bytes, 20,000 files). Largest file `manifest.json`, 1,547,378 bytes, which the budget exempts. The largest history file is `types.json`, 66,803 bytes.
- Ten largest history files: `types.json` 66,803; `species/pikachu.json` 30,222; `moves/substitute.json` 29,251; `species/arceus.json` 22,141; `moves/fire-spin.json` 18,992; `moves/metronome.json` 18,965; `moves/bind.json` 16,883; `moves/wrap.json` 16,883; `abilities/mold-breaker.json` 15,965; `moves/whirlpool.json` 15,012.
- Overlays per kind: ability 900 (114 records), forme 6,767 (1,017), item 16,265 (2,236), move 5,111 (618), species 2,600 (703), type 274 (18).
- Missing markers: 46,187 values, 3,830,340 marker bytes; no-source 18,524, did-not-exist 21,870, none-in-this-game 5,793.
- Not in the sources: 11 presence cells and 27 mechanics cells, listed in the report.
- Differences (Changes, with Overlays and Records in the report): move power 1,190, flags 253, PP 1,065, accuracy 1,074, type 15, category 92, target 25, priority 31; forme abilities 3,162, base stats 227, types 51; species egg groups 2,465; item Natural Gift 2,178, Fling 10,640, price 202 (403 overlays in 23 items).

## Against the Appendix A baseline

The baseline (move power 336, flags 321, PP 153, accuracy 144, type 132, category 127, target 38, priority 37; species abilities 1,355, base stats 338, types 85, egg groups 44; Natural Gift 171, Fling 3; item price 291 rows for 24 items) used a different unit, so the figures do not compare one to one. The report counts changes between every consecutive version group in release order, side games and DLC groups included, and treats a field that appears or disappears between groups as a change. Only item price compares directly: 23 items against 24. A ticket to pin the baseline's unit and compare like with like is surfaced.

## Left to others

The committed build manifest refresh belongs to ticket 069, which runs in parallel.
