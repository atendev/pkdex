---
type: task
blocked_by: [002-loading-and-limits, 009-simulator-values]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-30T08:56:15Z
---

# Ship CAP, Pokéstar and MissingNo. apart from ordinary data

## Question

`data/cap/`, `data/special/`, `dex.cap`, `dex.special`, and the build rule that keeps their IDs out of ordinary records.

Implements: [Which simulator values get fields](../../restore-omitted-data/tickets/010-simulator-fields.md). Read their Answers. Do not reopen them.

## Tests

- `dex.species.get('syclant')` is `undefined`; `dex.cap.species.get('syclant')` is a record.
- 83 CAP species and formes, 18 special records.
- The build fails if an ordinary record names a CAP or special ID, or an ID collides.

## Done when

- [ ] Ordinary counts and lists are unchanged.
- [ ] Tests above, type check and `bun run docs:check` pass
