---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/126-za-move-cooldowns-report.md, ../assets/135-za-duration-frame-range-columns-report.md]
---

# Add the Z-A duration, frame and range columns

## Question

[Add Legends: Z-A move cooldown values](./126-za-move-cooldowns.md) shipped only the cooldown. Bulbapedia's Z-A move list also holds duration, frame and range columns. Decide which of them become fields (the page states no unit for any of them), add those that agree with the za-textport dump, and record the rest in limitations.

## Answer

All the columns ship, in the `legends-za` and `mega-dimension` history: `Move.duration`, `Move.windUpFrames`, `Move.executionFrames` and `Move.range` (`min`, `max`, `effective`), and the same four on `MoveVariant` (Plus Move and Rogue Mega Evolution).

- Ticket 126 was wrong that the dump has no cooldown column. `Raw/waza_param_array.json` of za-textport holds every number column of Bulbapedia's list, and all seven agree on 340 base, 340 Plus Move and 105 Rogue rows (revision 4682830, dump `0eb14d7`).
- The new values come from the dump (tier `game-data`), not the page. A move with no row holds `no-source`. A zero ships as 0.
- Wind-up and execution are frames. No source states a unit for cooldown, duration or range, or what a range of 99 means: limitations and a gaps row.
- A cooldown, base or variant, now ships only where page and dump agree. No shipped value changes. The 7 Rogue markers stay.
- `tables/side-game-fields.json` is not regenerated (needs a real build), so the release build adds the new fields. No full live build was run.

Surfaced: Source Z-A cooldowns from the za-textport dump.

Council: round 2 approved, claude 8, gemini 9 (gpt skipped). Two minor problems declined. [Report](../assets/135-za-duration-frame-range-columns-report.md).

Timing: wall 28m, active 26m, user 0s, wait 1m, blocked 0s | research 1m, implement 18m, audit 2m (1 round), fix 4m | tools 61 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 192k | cost $1.78 sonnet-5-6 + $0.02 haiku-5-5
