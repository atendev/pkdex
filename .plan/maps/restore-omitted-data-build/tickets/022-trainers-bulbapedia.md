---
type: task
blocked_by: [002-loading-and-limits, 007-missing-items, 017-one-time-pokemon, 018-wild-places]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T20:11:19Z
---

# Ship trainer battles from Bulbapedia

## Question

The `TrainerBattle` shape, `dex.trainers`, per version group `index.json` and parts of up to 800,000 bytes, `classes.json`, the condition and number tables, and the three café, buffet and food court `facility` values.

Implements: [Trainer records](../../restore-omitted-data/tickets/019-trainer-records.md), [How Battle Café, Buffet and Food Court rewards ship](../../restore-omitted-data/tickets/039-cafe-buffet-rewards-shape.md), [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- The Black 2 Biker Zeke example of ticket 019 builds as written.
- A rebuild never renumbers an ID.
- An unknown condition or an unrecorded conflict fails the build.
- No part passes 1 MB.

## Done when

- [ ] Every location table and team block is a battle or is listed with a reason.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `wayfinder/restore-omitted-data-build-022c`, pushed. The audit stopped at its cap of five rounds; a new attempt gets five more.

**Done:** ticket built. All findings of rounds 1 to 5 fixed. `bun test tests` 2117 pass with one stale api report, regenerated and passing; `docs:check` and `tsc` pass. No full real build.

**Left:** a new council on the whole diff (no seat re-checked the two round 5 fixes: noted team without a prize; a trainer's own page wins when it has no place), then the resolution.

**Last verdicts:** claude (opus) DISAPPROVE 7, gemini DISAPPROVE 7, each with one blocking problem, both fixed. GPT skipped (Copilot credits).

**Declined:** Driftveil Charles -2/-4 and Elite Four Caitlin -5/-6 stay separate records: other game codes, or a different level.

**Offline check:** `OUT=<dir> bun <scratch>/code/build.ts`, then `code/tables.py <scratch>` rewrites the two tables; scratch: `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-d01479a8-1b92e145fe4dab49/15591b26-0b1a-4641-a9cf-5abc701de105/scratchpad/`.

**Facts:** `build:fixtures` leaves `data/`; delete it and `git checkout src/generated`. Never run `api-report` after `build:fixtures`: it writes the fixture vocabulary.

**Read first:** this ticket, `scripts/build/trainerBattles.ts`, decision tickets 019 and 039, `assets/022-trainers-bulbapedia-report.md`.

Decisions, user answers: none.
