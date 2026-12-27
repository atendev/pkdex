---
type: task
blocked_by: []
claimed_by:
assets: [../assets/188-granularity-za-move-fields-report.md]
---

# Name the Z-A timing, range and variant move fields in `granularity`

## Question

[Name the XD and Legends: Arceus table-sourced move fields in `granularity`](./179-granularity-xd-arceus-move-fields.md) surfaced this. The Z-A sources supply timing, range and variant move fields that `granularity` does not list.

## Answer

`granularity` now names, for `legends-za` and `mega-dimension`, `move.cooldown`, `duration`, `windUpFrames`, `executionFrames`, `range`, `plusMove` and `rogueMega`. The move overlay builder notes each value as it takes it from the za-textport shot table (and, for the variants, where Bulbapedia agrees). A missing marker is not noted.

**Reason.** A source specific to the group supplies the value, which is what `version-group` granularity means (as in ticket 179).

**Excluded:** the datamine's other move fields, which both groups already list. No shipped value changes outside `version-groups.json`. ([report](../assets/188-granularity-za-move-fields-report.md))

Timing: wall 18m, active 18m, user 0s, wait 0s, blocked 0s | setup 17m, audit 35s (1 round) | tools 39 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 108k | cost $0.69 sonnet-5-6 + $0.01 haiku-5-5
