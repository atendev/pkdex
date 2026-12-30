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

Branch `wayfinder/restore-omitted-data-build-022c` (the commit holding this note), pushed. Second attempt, 1 round of 5 used.

**State:** built; whole suite, `tsc` and `docs:check` pass. No build from live sources has run. No code changed in this attempt.

**Open, none fixed or rebutted.** Last verdicts: claude (opus) DISAPPROVE 5, gemini DISAPPROVE 7. GPT skipped (Copilot credits).

Blocking:
1. claude: rematches written as their own rows ship as separate battles (790 records); ticket 019 makes them teams of one battle. Emerald Haley is `hoenn-route-104-lass-haley-5` to `-8`. Look at `gather` and `mergeBattles`.
2. claude: the `trainers` step ignores `built.ids`, so a battle missing from the ID table gets a number nothing records. Fail the build on it.
3. gemini: `<ref>` text leaks into names (`hoenn-route-109-tuber-gwen-...`). Strip it in `plainText` and `cell`.
4. gemini: `fill` merges `prize` by field, giving `{amount: 0, currency}` (Snagem Hideout Biden). Compare it whole; enforce in the schema.

Minor:
5. claude: `fingerprint` changes when a species or team is corrected.
6. claude: Zeke's Black 2 ID is `-2`; ticket 019 shows none.
7. claude: partners look like opponents, `role` is never set.
8. gemini: the `placed` loop leaves `kind` and `page` stale.
9. gemini: `shadow` is not checked against `ShadowPokemon`, which ticket 019 requires.

**Then:** regenerate both tables (ID table from empty, unreleased), re-test, round 2 to both seats.

**Offline check:** scratch `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-d01479a8-1b92e145fe4dab49/15591b26-0b1a-4641-a9cf-5abc701de105/scratchpad/`: `OUT=<scratch>/code/out bun <scratch>/code/build.ts` (paths point at this worktree), then `python3 -I <scratch>/code/tables.py <scratch>` from the repo root; check the conflicts comment after.

**Facts:** `docs:check` needs `build:fixtures` and `compile`; then delete `data/` and `dist/` and `git checkout src/generated`. Run `api-report` only on the checked-in `src/generated`.

**Read first:** this ticket, `scripts/build/trainerBattles.ts`, `scripts/build/trainers.ts`, decision tickets 019 and 039, the report asset.

Decisions: in `assets/022-trainers-bulbapedia-report.md`. Declined: Driftveil Charles -2/-4 and Caitlin -5/-6. User answers: none.
