---
type: task
blocked_by: [022-trainers-bulbapedia]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T04:42:38Z
---

# Fill trainer teams from pret and za-textport

## Question

pret values for Generations 1 to 4 and the Z-A trainers. Measure package size after and record it.

Implements: [Trainer records](../../restore-omitted-data/tickets/019-trainer-records.md), [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- Roxanne in Emerald has her Potions first and three Full Restores on rematch.
- A pret row that joins nothing or two things is reported and not shipped.
- `00_test_data` does not ship.
- IVs and AI flags ship only for games whose conversion is confirmed.

## Done when

- [ ] Coverage per game reads `none`, `partial` or `present`, and the size is in the ticket.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch t3/fill-trainer-teams-pret-za-textport-2. Work is committed up to the commit before this note.

**Done:** the full live build passes (`bun run build`, then `--offline`). Type check and `bun run docs:check` pass. `bun test tests` passes without `data/`. pret class and alias tables, conflicts, Z-A formes, suffix table, `Game.trainerCoverage` with `tables/trainer-coverage.json`, fixtures, API report, schema pages.

**Fixed on the way (put in CHANGELOG or the report):** pokeruby move lists were cut to one move; trainer move aliases were empty (the step now runs after the history steps); page titles over 40 characters and one long catch-page heading failed the live build.

**Size (2026-12-31):** unpacked 108,681,156 bytes, tarball 11,155,040, 16,895 files. `data/trainers` is 9.9 MB. Under all limits. Write this in the ticket's answer.

**Left, in order:**
1. Docs: CHANGELOG, NOTICE, LICENSE-DATA, docs/limitations.md, ADR 0005 pins, then `bun run docs:check`. Gaps to list: Gen 1 items and AI; Z-A IVs, natures, abilities, LastHandMega; Vivillon, Flabébé and Furfrou looks of Z-A trainers; 3,394 Z-A rows without name or place; unjoined pret rows (see the build report).
2. deslop, council-audit, assets/023-trainers-datamine-report.md, resolve.

**With `data/` present, 2 tests fail:** `tests/client/pack.test.ts` (`special` is missing from `INDEXED_TYPES`, from ticket 010) and `tests/client/real.test.ts` sprite URL (cause not checked; neither was run on the base commit). A live build also differs from 8 golden records, because goldens follow the fixtures.

**Decisions (auto):** join after numbering; a pret row fitting more battles than there are alike rows "joins two things"; Z-A IVs not shipped; Gen 1 gets no `defaultMoves`; Z-A pool is the `dim_rank` ID without its number; `name:` keys join bosses whose page states no class; Pokémon of one species and level pair by moves; Z-A cosmetic forms ship as the base forme; an ID suffix applies only where a joined team bears it out; coverage is a curated table.

No council round has run.
