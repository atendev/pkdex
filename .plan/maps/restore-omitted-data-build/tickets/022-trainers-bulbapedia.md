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

Branch `t3/trainer-battles-bulbapedia-auto-mode`, SHA 0fe09f85. Stopped at 180k context, before the limit: the rest does not fit in what was left.

**Done:** record types at the end of `src/records.ts`; `scripts/history/bulbapediaTrainers.ts` (`extractTrainers`, 5 tests pass, typecheck passes); `tables/trainer-pages.json` (1,378 titles). On all pages it reads 9,756 rows and 7,165 team blocks and lists 458 blocks by reason.

**Left, in order:**
1. Register the pages in `BULBAPEDIA_PAGES` (`titles`, about ten entries, as `bulbapediaSpawns.ts` does) and add a `Bulbapedia` reader method. Check `proseProblems` is empty (4 prize cells failed before the last `key` fix).
2. `tables/trainer-conditions.json` and the classifier: games from the `game` parameter or headings (about 1,900 distinct headings), difficulty, rematch and starter from headings, captions and value notes. Unknown fails the build.
3. `scripts/build/trainers.ts`: join, merge, conflicts file, `tables/trainer-ids.json`, `splitParts`, `classes.json`, café, buffet and food court `facility`, leftovers listed.
4. Step, layout, schema, gate, `dex.trainers` and view, golden records, fixtures, docs, NOTICE, CHANGELOG, ADR 0005.

**Facts found:** row games are a `game` parameter (`1`, `6`, `colo`, `xd`, `PE`) on 4,100 of them, else from headings; team games are codes (`RS`, `B2W2`, `SwSh`, `Champs`, `Stadium` and `PBR` do not ship). `lop/*` templates after `Party` are facility pools (ticket 024). `TrainerPoké` is the anime. Difficulty values are tooltips on level and prize.

**Read first:** this ticket, `scripts/history/bulbapediaTrainers.ts`, `scripts/history/bulbapediaSource.ts`, decision tickets 019 and 039.

**Scratch copy (may be gone):** downloaded wikitext `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-4be6a938-ea82bfe8457842ad/d67f1e4c-d445-4c94-a695-5e4878d067c5/scratchpad/wiki/pages.json`, extract `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-4be6a938-ea82bfe8457842ad/d67f1e4c-d445-4c94-a695-5e4878d067c5/scratchpad/wiki/extract.json`, runner `/home/aten/.cache/claude-tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-4be6a938-ea82bfe8457842ad/d67f1e4c-d445-4c94-a695-5e4878d067c5/scratchpad/tool/run.ts`.

Decisions, council rounds, user answers: none yet.
