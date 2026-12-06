---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796228083
assets: []
---

# Remove the no-op .npmignore

## Question

Surfaced by [Remove stale package-lock.json](./052-remove-package-lock.md). `.npmignore` appears to have no effect, because `package.json` `files` controls what ships. Confirm that with a packed file list before and after, then delete it. Do not reopen decisions.

Done: the packed file list is identical without the file, the file is gone, and tests and `tsc` stay green.

## Answer

Deleted `.npmignore`. `package.json` `files` alone decides what ships. `npm pack` and `bun pm pack` each list the same 11,965 entries before and after, and both tarballs are byte-identical. Files planted inside `dist/` and `data/` to match every old pattern shipped with and without it, so it was not working as a safety net either. No script, workflow or doc outside `.plan/` named it.

Typecheck and tests (584 pass) pass locally.

Excluded: a version bump or changelog entry, because the tarball does not change, and editing older `.plan/` notes that mention the file.

Report: [057-remove-npmignore-report.md](../assets/057-remove-npmignore-report.md)

Timing: wall 2m, active 2m, user 0s, wait 0s, blocked 0s | implement 1m, record 32s | tools 23 (1 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 79k | cost $0.64 sonnet-5-5 + $0.00 haiku-5-5
