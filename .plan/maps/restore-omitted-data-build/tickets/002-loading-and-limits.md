---
type: task
blocked_by: []
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-28T09:18:00Z
---

# Loading rules and size limits for new data

## Question

The shared parts every new folder needs: a lookup that reads its files on first call, the split of a file over 1 MB into `index.json` and numbered parts, and the new limits.

Implements: [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- Tree fails over 130 MB and warns over 120 MB; file count warns over 25,000.
- The release check warns when the packed tarball passes 12 MB and fails over 15 MB.
- A test records file reads: existing calls (`species.get`, `formes.list`, `dex.at`) read no new folder.
- A browser bundle that imports `pkdex` pulls in no data JSON.
- A fixture over 1 MB splits into parts and no record is cut in two.

## Done when

- [ ] The limits and both helpers are in place, with the file-read and bundle tests passing.
- [ ] Tests above, type check and `bun run docs:check` pass
