---
type: task
blocked_by: []
claimed_by:
assets: [../assets/165-champions-catch-rate-friendship-report.md, ../assets/176-granularity-side-game-species-fields-report.md]
---

# Name the table-sourced species fields in `granularity` for the other side games

## Question

[Decide what Champions catch rate and friendship should ship](./165-champions-catch-rate-friendship.md) surfaced this. `scripts/history/compare.ts` notes catch rate and friendship only for the Z-A groups, so the side-game table calls them inferred in Colosseum, XD, Let's Go, BDSP and Legends: Arceus, though game tables supply them. Check the other table fields for the same fault. A full build regenerates `tables/side-game-fields.json`.

## Answer

Colosseum, XD, Let's Go, BDSP and Legends: Arceus now list in `granularity` every forme and species field their own tables supply, not only catch rate and friendship. `resolveHistory` notes a field when the group's PKHeX or XD row holds it, and Almar's three fields for Colosseum (base experience, catch rate, friendship). Abilities are left out where the mechanic is absent. Z-A and Champions are unchanged.

**Reason.** A source specific to the group supplies the value, which is what `version-group` granularity means. The same fault reached the other table fields.

**Excluded:** the main games and the XD and Arceus move tables, which have the same gap and are surfaced as their own tickets. No shipped value changes; only `version-groups.json` does.

`tables/side-game-fields.json` is regenerated from a full build. ([report](../assets/176-granularity-side-game-species-fields-report.md))

Timing: wall 56m, active 55m, user 0s, wait 1m, blocked 0s | implement 54m, audit 2m (1 round) | tools 66 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 188k | cost $1.65 sonnet-5-6 + $0.01 haiku-5-5
