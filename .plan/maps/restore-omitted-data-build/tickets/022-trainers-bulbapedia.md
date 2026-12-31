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

Branch `wayfinder/restore-omitted-data-build-022d` (the commit holding this note), pushed. Second attempt, 1 round of 5 used. Round 2 is not dispatched.

**State:** all nine problems of round 1 are answered. Whole suite (2130 pass, 0 fail), `tsc` and `docs:check` pass. No build from live sources has run; the tables come from saved pages.

**Problems, fixed but not re-checked.** Last verdicts: claude (opus) DISAPPROVE 5, gemini DISAPPROVE 7. GPT skipped (Copilot credits).

1. claude, blocking: rematch rows and blocks are now teams of one battle (`joinRematches`, `readHeadings`, `Rematch` dividers). Haley is one battle per version group.
2. claude, blocking: the `trainers` step fails on a battle `trainer-ids.json` lacks.
3. gemini, blocking: `<ref>` text is stripped (`withoutNotes`).
4. gemini, blocking: `prize` is compared whole, and the schema enforces the currency.
5. claude, minor, rebut: a corrected Pokémon fails the build, and its entry is corrected in place (table comment).
6. claude: numbers count per version group, so Zeke's ID has none.
7. claude: `role: "partner"` comes from headings.
8. gemini: the `placed` loop updates `kind` and `page`.
9. gemini: a shadow without a record is listed.

**Also changed, found on the way:** version marks on names narrow the games; a team may state `games`; a cell keeps every note; prizes and levels followed by other text are read; Battle Points and Poké Coupons get their currency; a team whose level is noted ships without a prize.

**Left, in order:** `deslop` on the diff; council round 2 to both seats with the whole work; then resolve the ticket, commit, push, open the pull request.

**Offline check:** `S=/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-6f8b43b3-f128edb558092443/501d73ef-d3b5-4319-90d9-dac7f64c6f80/scratchpad`, then `OUT=$S/code/out bun $S/code/build.ts` (paths point at this worktree) and `python3 -I $S/code/tables.py $S` from the repo root. `$S/code/dup2.ts` lists people who still have several battles.

**Facts:** `docs:check` needs `build:fixtures` and `compile`; then delete `data/` and `dist/` and `git checkout src/generated` before the suite or `api-report`. After a change to the page reader, refresh the trainer pages of `tests/fixtures/pipeline/bulbapedia.json.gz` (`$S/code/fix.ts`).

**Read first:** this ticket, `scripts/build/trainerBattles.ts`, `scripts/build/trainers.ts`, decision tickets 019 and 039, the report asset.

Decisions: in `assets/022-trainers-bulbapedia-report.md`. Declined: Driftveil Charles -2/-4 and Caitlin -5/-6. User answers: approved two guarded shell commands, both done.
