---
type: task
blocked_by: [027-move-history, 028-forme-species-history, 029-ability-item-history]
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/059-version-group-granularity-report.md]
---

# Write version group granularity to version-groups.json

## Question

Write `granularity` on each record in `version-groups.json`, once move, forme and ability and item history exist. Surfaced by [Build move history](./027-move-history.md).

## Answer

Every record in `version-groups.json` now has `granularity`. It lists the `kind.field` and `presence.kind` keys that a source of the group's own has a row or override for, each with the value `version-group`. A key not listed comes from the generation. A new `version-group-granularity` step builds it after the history step, and an applied group-keyed manual fill adds its field.

Reason: spec 2 and spec row 10 define granularity by how a value was sourced, so it is read from the history resolver, the `@pkmn` mod rows, PokeAPI price rows and the presence sources.

The work also fixed a bug: `Dex.mod` merged parent values into the mods' `inherit` rows, so inherited values read as a group's own. One shipped value changed, a Swift overlay that gains `category: physical`.

Excluded: `unknown` presence exceptions, PokeAPI item game indexes, and DLC copies of a base that has no mod. The full list of choices is in the [decision report](../assets/059-version-group-granularity-report.md).

The real build was checked with scratch, uncommitted `unknown` rows past the check 22 errors, which predate this ticket and have their own ticket.

Timing: wall 44m, active 41m, user 0s, wait 1m, blocked 0s | implement 36m, audit 5m (2 rounds), handoff 41s | tools 215 (5 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 161k | cost $5.19 sonnet-5-5 + $0.02 haiku-5-5
