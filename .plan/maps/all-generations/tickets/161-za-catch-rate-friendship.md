---
type: task
blocked_by: []
claimed_by:
assets: [../assets/129-bulbapedia-list-cross-check-report.md, ../assets/161-za-catch-rate-friendship-report.md]
---

# Fill Legends: Z-A and Mega Dimension catch rate and friendship from za-textport

## Question

[Check shipped values against Bulbapedia's list pages](./129-bulbapedia-list-cross-check.md) found that za-textport disagrees with the shipped catch rate (41 species) and friendship (85) in these two groups. Fill the za-textport values.

## Answer

Filled. `Species.catchRate` and `Species.baseFriendship` in the `legends-za` and `mega-dimension` history now come from the default forme's row of za-textport's personal table, where they differ from the top-level value: 41 species for catch rate and 85 for friendship, as ticket 129 counted.

Excluded: the top-level values, and the other-forme values (Hoopa Unbound and Galarian Stunfisk friendship 50), which a species field cannot hold. No full real-source build was run. ([report](../assets/161-za-catch-rate-friendship-report.md))

Timing: wall 8m, active 8m, user 0s, wait 0s, blocked 0s | setup 7m, audit 59s (1 round) | tools 51 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 177k | cost $1.33 sonnet-5-6 + $0.01 haiku-5-5
