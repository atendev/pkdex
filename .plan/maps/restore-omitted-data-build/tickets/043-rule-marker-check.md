---
type: task
blocked_by: []
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T14:36:09Z
---

# Check missing-value markers inside stat and battle rules

## Question

The missing-value marker check skips the lists inside `stat-rules.json` and `battle-rules.json`. Make it check them. [Ship restaurant, café and stall food](./027-eateries.md) found it.

## Done when

- [ ] The check reads those lists, and tests, type check and `bun run docs:check` pass
