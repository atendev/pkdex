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

## Answer

Deleted `package-lock.json`. Bun is the toolchain: both workflows install with `bun install --frozen-lockfile`, and the lockfile checks in `scripts/` read `bun.lock`. No script, workflow or doc outside `.plan/` named the file.

Typecheck, tests (562 pass, 10 skip), the schema fingerprint check, the declaration build and the doc gates pass locally.

Excluded: removing `.npmignore`, and editing older `.plan/` notes that mention the file.

Report: [052-remove-package-lock-report.md](../assets/052-remove-package-lock-report.md)

Timing: wall 1m, active 1m, user 0s, wait 0s, blocked 0s | implement 36s | tools 14 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 68k | cost $0.41 sonnet-5-5 + $0.00 haiku-5-5
