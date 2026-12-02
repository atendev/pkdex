---
type: chore
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---

# Remove stale package-lock.json

## Question

Surfaced by [Implement the createDex client](./036-client-api.md). A stale `package-lock.json` sits beside `bun.lock`. Confirm nothing reads it (scripts, workflows, docs), delete it, and keep the repo green.

Done: the file is gone and no script or workflow names it.
