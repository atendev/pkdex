---
type: task
blocked_by: [041-client-rename-keys]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/043-learn-method-selector-renames-report.md]
---

# Follow renames in the learn method selector

## Question

`learnsets.get({ method })` checks its value against `learn-methods.json` without reading renames, so an old learn method ID is `bad-argument` there. Follow renames in that selector and add a test. No learn method has been renamed yet. Found by [Fix client rename keys](./041-client-rename-keys.md). Do not run `release.yml` or publish.

## Answer

The `method` option of `learnsets.get` and `moves.learners` now follows `learn-methods` renames, one hop, as one value, in an array or under `{ not }`. The selector resolves each value through `learnMethods.get`, which already follows renames, the same way the `versionGroup` selector is wired, so `learn-methods.json` is read only when `method` is given. An unknown method stays `bad-argument`. Excluded: a docs or changelog entry and a new gate test case. Decisions and audit: [report](../assets/043-learn-method-selector-renames-report.md). Nothing was released or published.

Timing: wall 5m, active 4m, user 0s, wait 50s, blocked 0s | implement 3m, audit 1m (1 round) | tools 40 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 133k | cost $1.10 sonnet-5-5 + $0.00 haiku-5-5
