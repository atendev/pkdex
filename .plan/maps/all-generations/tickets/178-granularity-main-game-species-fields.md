---
type: task
blocked_by: []
claimed_by:
assets: [../assets/178-granularity-main-game-species-fields-report.md]
---

# Name the table-sourced species fields in `granularity` for the main games

## Question

[Name the table-sourced species fields for the other side games](./176-granularity-side-game-species-fields.md) surfaced this. The main games have the same gap: find the species and forme fields their own tables supply and list them.

## Answer

Every version group with a PKHeX table now lists in `granularity` the species and forme fields its table supplies, as the side games already did. `gold-silver` and `crystal` also list base friendship, from pret's engine constant.

**Reason.** A source specific to the group supplies the value, which is what `version-group` granularity means.

**Excluded:** the Japanese groups' catch rate, which comes from the Red and Blue table and not one of their own. No shipped value changes outside `version-groups.json`. ([report](../assets/178-granularity-main-game-species-fields-report.md))

Timing: wall 48m, active 48m, user 0s, wait 0s, blocked 0s | setup 50s, implement 44m, audit 3m (2 rounds) | tools 56 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 169k | cost $1.29 sonnet-5-6 + $0.01 haiku-5-5
