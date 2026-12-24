---
type: task
blocked_by: []
claimed_by:
assets: [../assets/179-granularity-xd-arceus-move-fields-report.md]
---

# Name the XD and Legends: Arceus table-sourced move fields in `granularity`

## Question

[Name the table-sourced species fields for the other side games](./176-granularity-side-game-species-fields.md) surfaced this. The XD and Legends: Arceus move tables supply fields that `granularity` does not list.

## Answer

`granularity` now names, for `xd` and `legends-arceus`, every move history field a source of the group supplies. `xd`: accuracy, ailments, critRatio, flags, hpCut, power, pp, priority, statChanges and type (XD-Code's table and the Shadow records). `legends-arceus`: accuracy, ailments, critRatio, drain, heal, hpCut, multihit, ohko, power, pp, recoil, statChanges and styles (PKHeX's PP table, Serebii and Bulbapedia). The move overlay builder notes each value as it takes it, and `moves-history` now reads `versionGroupSnapshots` so that `version-group-granularity` can follow it.

**Reason.** A source specific to the group supplies the value, which is what `version-group` granularity means (as in ticket 176).

**Excluded:** Z-A and Champions. No shipped value changes outside `version-groups.json`. ([report](../assets/179-granularity-xd-arceus-move-fields-report.md))

Timing: wall 15m, active 15m, user 0s, wait 12s, blocked 0s | grill 1m, implement 12m, audit 1m (1 round) | tools 51 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 182k | cost $1.39 sonnet-5-6 + $0.01 haiku-5-5
