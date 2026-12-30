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

Branch `wayfinder/restore-omitted-data-build-022` (the commit holding this note). The ticket is several threads of work; splitting it (read, build, ship) is worth weighing.

**Done:** record types (end of `src/records.ts`); `bulbapediaTrainers.ts` (page reader); `trainerConditions.ts` (`readGames`, `readNote`) with `tables/trainer-conditions.json` (62 story notes, slugs made from the note, unchecked); `scripts/build/trainers.ts` (ID numbering, index and parts).

**Left, in order:**
1. Register `tables/trainer-pages.json` in `BULBAPEDIA_PAGES` (`titles`, about ten entries) with a reader method. Do it with step 4: the fixtures need the extracts.
2. Finish conditions. `readGames` misses 1,791 of 18,424 blocks, mostly under a bare "Trainers" or "Generation X > floor" heading. `readNote` misses 389 notes (1,729 uses): "First/Third battle", "Reward match N", Gold Writ prizes, seasons, long `before`/`after` keys cut at 40. Headings and captions (starter, difficulty, rematch, rank) are not read yet. Unknown must fail the build.
3. `scripts/build/trainers.ts`: join, merge, conflicts file, `tables/trainer-ids.json`, `classes.json`, café, buffet and food court `facility`, leftovers listed. Test the Zeke example and the unrecorded conflict.
4. Step, layout, schema, gate, `dex.trainers` and view, golden records, fixtures, docs, NOTICE, CHANGELOG, ADR 0005.

**Facts:** `lop/*` templates after `Party` are facility pools (ticket 024). `TrainerPoké` is the anime. `Stadium`, `PBR`, `Champs` do not ship. Run `bun install` first; history tests need `--timeout 120000`.

**Read first:** this ticket, the three scripts, decision tickets 019 and 039.

**Scratch copy (may be gone):** `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-4be6a938-ea82bfe8457842ad/d67f1e4c-d445-4c94-a695-5e4878d067c5/scratchpad/wiki/` (`pages.json` wikitext, `extract.json`).

Decisions, council rounds, user answers: none yet.
