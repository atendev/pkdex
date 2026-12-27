---
type: task
blocked_by: []
claimed_by:
assets: [../assets/129-bulbapedia-list-cross-check-report.md, ../assets/162-raticate-catch-rate-report.md]
---

# Fix Raticate's catch rate in the Japanese groups

## Question

[Check shipped values against Bulbapedia's list pages](./129-bulbapedia-list-cross-check.md) found the shipped value wrong. Fix it as the report describes.

## Answer

`red-green-japan` and `blue-japan` now ship Raticate's catch rate as 90. They have no PKHeX table, so they shipped the current 127. The build takes their catch rate, and no other value, from the Red and Blue table (PKHeX `rb`; pret/pokeyellow and Bulbapedia agree on 90). Only Raticate changes.

Excluded: reading the rest of the `rb` table for these groups, which this ticket's evidence does not cover. Their base experience still ships the current value (Raticate 145, Red and Blue 116). ([report](../assets/162-raticate-catch-rate-report.md))

Timing: wall 11m, active 11m, user 0s, wait 0s, blocked 0s | setup 9m, audit 1m (1 round) | tools 55 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 140k | cost $1.18 sonnet-5-6 + $0.00 haiku-5-5
