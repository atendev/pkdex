---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:25:33Z
assets: [../assets/126-za-move-cooldowns-report.md]
---

# Add the Plus Move and Rogue Mega Evolution variants of Z-A moves

## Question

[Add Legends: Z-A move cooldown values](./126-za-move-cooldowns.md) read only the base move rows of Bulbapedia's Z-A list. Z-A also has Plus Move and Rogue Mega Evolution variants of moves. Read them from the same page, say whether each variant needs its own record or a field on the move, and fill what both Bulbapedia and the za-textport dump agree on.

## Handoff

Branch `t3/za-plus-rogue-move-variants`, tag `wfm-all-generations-134-1797425899`, base `wayfinder/all-generations-master`. Last audit round: 0 (no council run yet). Work commit `21b6ea4` (wip).

**Done.** Built and checked: `tsc` clean, `bun test tests` 1632 pass 0 fail, `docs:check` all ok but the dist snippet typecheck (as in 126), schema docs, api report and fingerprint regenerated, golden unchanged.
- Design: a variant is a field, not a record. `Move.plusMove` and `Move.rogueMega` (`MoveVariant { power?, cooldown }`), `@history`, in `legends-za` and `mega-dimension` only. Same shape as `Move.styles`.
- Rule: ships only where page power equals the dump's power for the variant row (`ExtentionType` 1 Plus, 2 Rogue). Else `no-source`; no key where neither source has the variant.
- Live read (revision 4682830, scratch script in the scratchpad, not shipped): Rogue 104 values, 7 markers (moves 40, 84, 86, 202, 341, 670, 710: dump row, no page row). Plus 87 values (no-power moves, cooldown only), 253 markers (page power is 1.2x the dump's variant row for all 253). Page repeats row 2304 identically; dump repeats move 304 ExtentionType 2.
- Code: `scripts/history/zaMoves.ts` (`extractZaMoves` variant rows, `zaVariants`), `zaTextportSource.ts` (`plusPower`, `roguePower`, cache key `v2`), `zaTextport.ts`, `moveOverlays.ts`, `scripts/schema/moves.ts`, `src/records.ts`, `src/missing.ts`, `mechanicTable.ts`. Bulbapedia page `version` was NOT bumped to 2 yet: do it in `scripts/history/bulbapediaSource.ts` (the `legends-za-moves` entry) and check the cache key test still passes.
- Docs: ADR 0005 update 2026-12-16 (ticket 134), limitations, CHANGELOG, LICENSE-DATA, maintaining, gaps.md.

**Left, in order.**
1. Bump the `legends-za-moves` page `version` to 2 (see above), rerun `bun test tests`, regenerate nothing else.
2. Run `deslop` on the diff against `wayfinder/all-generations-master`.
3. Council audit (`council-audit`), up to 5 rounds, judged against this ticket's question: own record or field, variants read from the page, fill what both sources agree on.
4. Write the decision report to `.plan/maps/all-generations/assets/134-za-plus-and-rogue-move-variants-report.md` (no unslop). Decisions: field not record; two fields not one `variants` object (marker per variant); strict agreement gate; Plus damaging moves `no-source`; Rogue dump-only rows `no-source`; duplicates kept once; duration, frames and range left to ticket 135; Mega Dimension carries both like the cooldown.
5. Write `## Answer` in this file, run the Timing close (`wf-time.py close`), delete this Handoff section, commit, push without force, open a PR against `wayfinder/all-generations-master` and link it.
6. Report: Decisions line plus surfaced tickets: Plus Move power rule or source (253 damaging moves, `research`/`task`, no blockers); the unit of the cooldown stays open from 126.

Files to read first: `scripts/history/zaMoves.ts`, `tests/history/zaMoves.test.ts`, the ADR 0005 update 2026-12-16, `.plan/maps/all-generations/assets/gaps.md` (last Z-A rows).
