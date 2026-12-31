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

Branch t3/fill-trainer-teams-pret-za-textport, work at 79fd1f42. Type check and the three trainer test files pass.

**Done:** sources `scripts/history/{pretTrainersSource,zaTrainersSource}.ts`, joins `scripts/build/{trainerValues,zaTrainers}.ts`, step wiring, schema, records, `tests/build/trainerValues.test.ts`. All ten pret decoders read the pinned repos.

**Left, in order:**
1. Full `bun run build` (this worktree's `.cache/` is partly filled; Bulbapedia fetching is slow). It will fail until 2 and 3 are done.
2. Fill `tables/pret-trainers.json`: class constants per repo to Bulbapedia class slugs (derive from species+level matches), plus move/item/species aliases.
3. Record `pret|…` conflicts in `tables/trainer-conflicts.json`; map missing Z-A held items; check moves' `num` is unique.
4. Check Z-A joins and `Sex` 1/2 against joined blocks. Add the suffix-to-condition table only for suffixes a joined block proves; else list as a gap.
5. Fixtures and trust map for the two new adapters (`bun test tests` fails on them now; compare with the base commit).
6. `Game.trainerCoverage`: none; present for games with za-textport; else partial.
7. Docs: CHANGELOG, NOTICE, LICENSE-DATA, limitations (IVs/AI gaps: Gen 1 AI, items and moves; Z-A IVs, natures, abilities, LastHandMega), ADR 0005 pins, schema page, `bun run docs:check`. Measure package size before and after; write it here.
8. deslop, council-audit, report, resolve.

**Decisions (auto):** join after numbering; a pret row fitting more battles than there are alike rows "joins two things"; Z-A IVs not shipped (conversion unconfirmed); Gen 1 gets no `defaultMoves`; Z-A pool = `dim_rank` ID without its number.

Saved Bulbapedia pages for offline checks: `~/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-105fa852-a74772fdc8974d41/*/scratchpad/wiki/pages.json`. No council round has run.
