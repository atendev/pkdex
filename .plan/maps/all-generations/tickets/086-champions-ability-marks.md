---
type: task
blocked_by: [084-upgrade-pkmn-for-champions]
claimed_by: wfm-all-generations-master-1796786119
assets: [../assets/084-upgrade-pkmn-for-champions-report.md, ../assets/086-champions-ability-marks-report.md]
---

# Read the Champions mod's ability marks in presence

## Question

Presence does not read the Champions mod's ability marks, so seven older abilities read wrong there. Read them. The mod has no entry for Special Order and so marks it `Future`, although the three Tatsugiri Megas carry it, so Special Order needs its own rule. Found by [Move the @pkmn packages to 0.11.2 and redate the Champions mod](./084-upgrade-pkmn-for-champions.md); see "For the new ticket" in its report.

## Answer

Champions ability presence now reads the `@pkmn/mods` champions mod, as its formes, moves and items already do. Aura Guard, Dragonize, Eelevate, Fire Mane, Mega Sol, Piercing Drill and Spicy Spray become present. Special Order's rule is the cited entry `ability:special-order:champions:present`, because the mod has no row for it and keeps the Generation 9 `Future` mark while the three Tatsugiri Megas have it. `champions.granularity` gains `presence.abilities`.

All 318 abilities now read present there. The mod marks none absent, so 81 that no present forme has still read present; [gaps.md](../assets/gaps.md) holds the row.

Excluded: a code rule that makes any ability a present forme has present (it would serve one case), a decision on those 81 abilities, and the `gen8bdsp` mod's nine ability marks. See the [decision report](../assets/086-champions-ability-marks-report.md).

Timing: wall 16m, active 13m, user 0s, wait 2m, blocked 0s | setup 1m, implement 5m, audit 7m (4 rounds) | tools 131 (7 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 154k | cost $3.01 sonnet-5-5 + $0.01 haiku-5-5
