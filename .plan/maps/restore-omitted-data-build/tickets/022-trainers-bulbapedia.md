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

Branch `wayfinder/restore-omitted-data-build-022b` (the commit holding this note), pushed.

**Done:** the whole ticket is built and wired (`dex.trainers`, step, schema, fixtures, docs, tables). Before the audit fixes: `bun test tests` 2101 pass, `tsc` and `docs:check` passed. Deslop skipped. No full real build.

**Left:** fix the council's round 1 problems, re-run tests, regenerate `tables/trainer-ids.json` (from empty) and `trainer-conflicts.json`, then council round 2.

**Council round 1:** claude (opus) DISAPPROVE 3. Gemini and GPT skipped (quota; recheck). 1 round of 5 used. All open, none rebutted:
1. blocking: a bare generation `game` code gives every game of the generation. Narrow by the location's `region` (location records have it), else list.
2. blocking: ` (game)` link text ships in names and ids.
3. blocking: same battle twice when names differ ("Steven" / "Steven Stone").
4. blocking: rows without `when` duplicate captioned starter teams (`nuvema-town-pkmn-trainer-cheren`).
5. blocking: a name or caption condition discards difficulty and rematch values, unlisted (`trainer()` in `trainerBattles.ts`).
6. blocking: caption plus name note makes two teams, not one with both keys.
7. minor: duplicate or broken slugs in `trainer-conditions.json` (lake of rage, mahogany town, `snagging-all-shadow-pok-mon`).
8. minor: `base ?? fallback` puts a condition-only value on the unconditional team.

**Offline data check:** scripts `code/build.ts` in the scratch folder below run `buildTrainers` over `wiki/pages.json` with the built data of worktree `t3-cbdc7af8-8664f9794606f20a/data`; `code/ids.json` and `code/conflicts.json` become the two tables (`OUT=<scratch>/code bun <scratch>/code/build.ts`). Scratch: `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-ce15db25-c34d755c491e3848/390d5c3c-5679-4618-82bf-dde817557ff7/scratchpad/`.

**Facts:** `build:fixtures` leaves `data/`; delete it and `git checkout src/generated` before `bun test`. Full tests can take 10 minutes under load.

**Read first:** this ticket, `scripts/build/trainerBattles.ts`, `scripts/history/trainerConditions.ts`, decision tickets 019 and 039.

Decisions, user answers: none.
