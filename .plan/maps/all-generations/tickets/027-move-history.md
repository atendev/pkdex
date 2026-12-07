---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core, 020-view-missing-fields]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build move history

## Question

Ship overlays for every move history field, effect text included, with side-game `no-source` markers (Legends: Arceus, Z-A and Mega Dimension power, accuracy, PP and effects, and Growth's type in Z-A), `moveCategory` shapes, the simulator devices, Curse's `???` type and their history facts. Add the gap rows it finds. Read [spec.md](../spec.md) section 2.1, 3.1, 4 and 5.

## Handoff

Branch `t3/build-move-history-auto-mode-2` at `70b80ee`. Build, tests, facts and gap rows are done. **Audit round 1 used.**

Round 1 (full council):
- claude APPROVE 8, 4 minors, all to decline: move facts run only in the gate build; `no-source` on every side-game effect field is what spec check 8 asks; Blizzard 30% text mismatch has a gap row; no Bide fact (now added).
- gpt APPROVE 8, 1 minor to decline: Growth marker in Mega Dimension (Z-A's DLC).
- gemini DISAPPROVE 7: blocking, no Bide fact (fixed in `70b80ee`); minor, `tests/transform/moves-abilities.test.ts:28` helper strips history, so `UPDATE_GOLDEN` would write snapshot-only records over golden move history (open, check and fix).

Left, in order:
1. Fix or decline the `UPDATE_GOLDEN` minor.
2. Run `bunx tsc --noEmit`, `bun test tests` (600000 timeout), `bun run build:fixtures` (proves the Bide fact; then move `data/` to the scratchpad), `bun run release fingerprint --check`.
3. Round 2: re-check by all three seats (approvals are stale after the fix). Diff: `git diff 582b229..HEAD` without `tests/golden/moves.json` and tickets, saved under `.cache/council/`.
4. Decision report, timing close, `## Answer`, push, DONE.

For the report: 618 of 935 moves carry history, 1.96 MB overlays (0.68 MB markers), largest move file 29 KB. Extra fix: Champions Curse keeps its ailment (`MOVED_TO_CODE`). Curse `unknown`, Bide and by-type category were already built. Shadow Rush's fact is ticket 030's.

Surfaced: nothing writes `granularity` to `version-groups.json` (task, after 027 to 029); view types must type overlay-only markers (`OVERLAY_MARKER_FIELDS`) as `T | Missing` (belongs to the client view ticket).

Read first: this section only.
