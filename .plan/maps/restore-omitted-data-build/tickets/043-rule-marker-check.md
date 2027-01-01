---
type: task
blocked_by: []
assets: [../assets/043-rule-marker-check-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T14:36:09Z
---

# Check missing-value markers inside stat and battle rules

## Question

The missing-value marker check skips the lists inside `stat-rules.json` and `battle-rules.json`. Make it check them. [Ship restaurant, café and stall food](./027-eateries.md) found it.

## Done when

- [x] The check reads those lists, and tests, type check and `bun run docs:check` pass

## Answer

The marker check now reads the lists inside `stat-rules.json` and `battle-rules.json`. Both files are one record of lists, and the check had read them as a set of rows and skipped each list. They now sit with `eateries` in the set of one-record outputs.

The markers the rule builders write today all pass, so no record type or data changed. Nothing else was widened.

Tests (2275 pass, 12 skipped), type check and `bun run docs:check` pass. The live build was not run.
