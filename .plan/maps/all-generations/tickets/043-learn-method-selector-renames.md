---
type: task
blocked_by: [041-client-rename-keys]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Follow renames in the learn method selector

## Question

`learnsets.get({ method })` checks its value against `learn-methods.json` without reading renames, so an old learn method ID is `bad-argument` there. Follow renames in that selector and add a test. No learn method has been renamed yet. Found by [Fix client rename keys](./041-client-rename-keys.md). Do not run `release.yml` or publish.
