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
