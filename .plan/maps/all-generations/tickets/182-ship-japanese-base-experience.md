---
type: task
blocked_by: [172]
claimed_by:
---

# Ship the Red and Blue base experience in the Japanese groups

## Question

[Decide the Japanese groups' base experience](./172-japanese-groups-base-experience.md) surfaced this. Build the rules and checks in its Answer.

## Answer

Built as ticket 172 decided. `red-green-japan` and `blue-japan` take `baseExperience` from the `red-blue` table, through the group map the catch rate borrow uses, now `BORROWED_TABLE_GROUP`. No other field, `granularity` entry, marker or exception changed. 148 species change in each group, and `docs/limitations.md` states the inference and its evidence ([report](../assets/182-ship-japanese-base-experience-report.md)).

Timing: wall 8m, active 7m, user 0s, wait 48s, blocked 0s | implement 6m, audit 1m (1 round) | tools 36 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 126k | cost $0.86 sonnet-5-6 + $0.01 haiku-5-5
