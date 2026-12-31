---
type: task
blocked_by: [002-loading-and-limits, 007-missing-items, 022-trainers-bulbapedia]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T04:42:38Z
---

# Ship battle facility pools

## Question

15 files under `battle-facilities/`, `dex.battleFacilities`, built from Bulbapedia with pret as check and source for two Battle Tents.

Implements: [How battle facility pools ship](../../restore-omitted-data/tickets/029-battle-facility-pool-shape.md). Read their Answers. Do not reopen them.

## Tests

- The EV rule turns 252 into 255 only where the game's code confirms it, with a count.
- Emerald trainers that cross the high-tier mark get two pools.
- A set joins on forme, moves, then item; an unrecorded conflict fails.

## Done when

- [ ] All 15 files ship and the index is generated from them.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/facility-pools-auto-mode-3` (tip = the commit holding this note). Stay on it or cut a new one from it.

Done: the whole build. All 15 files and the index build in the pipeline; 2179 tests passed with `data/` absent, the new real-build test passed against a fixture build, typecheck and `docs:check` pass; docs, CHANGELOG, NOTICE, LICENSE-DATA, limitations, api report and source manifest are written.

Left, in order:
1. Deslop: run once, no changes needed so far.
2. Council (0 of 5 rounds used; usage was OK, 42% of the 5-hour window). Review diff: `git diff cf2cac97 HEAD -- . ':!api' ':!tests/fixtures' ':!docs/schema' ':!tables/facility-pages.json'` (about 2,800 lines).
3. Resolve the ticket, write `assets/024-facility-pools-report.md`, delete this section, commit, push, return `DONE` with a Decisions line.

Decisions made in auto mode, for the report and the council:
- Platinum, HeartGold and SoulSilver share one pool list. By name, Platinum's pret lists equal the page's (296 of 300; 4 are two shared names), and HeartGold's equal by number (300). Ticket 029 expected 93 lists to split by game; the council should check this.
- 61 Diamond and Pearl trainer lists differ from pret's; pret's ship, recorded in `tables/battle-facilities.json`.
- `MAX` rank is written as 11.
- Special Tree trainers and BDSP Master Class bosses are left to trainer battles; the BDSP pair "Edmund and Edmund" is left out (the page says it cannot be picked).
- No Emerald Factory IVs, so no `streakOf` row: no page or pinned pret file states them.
- IVs ship only where a page states them (see limitations).
- Added 4 BDSP Master Class Double pages to `tables/facility-pages.json`.
- The Bulbapedia fixture grew from 0.2 MB to 2 MB.

No declined problems. No open council problems. User answers: one shell guard hold, Run it.

Read first: decision ticket 029, `scripts/build/battleFacilities.ts`, `tables/battle-facilities.json`.
