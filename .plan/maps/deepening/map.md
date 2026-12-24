# Deepening

## Destination

The build's presence, precedence and source rules each live in one deep module, with no change to the built data unless a ticket says so.

## Notes

- Base branch is `wayfinder/all-generations-master` at `eeea303`, not `main`. This map's master branch, `wayfinder/deepening-master`, is already cut from it.
- Release is on hold. Do not merge to `main`, run `release.yml` or publish.
- CI is billing-blocked: check locally (typecheck, `bun test tests`, `release fingerprint --check`, `docs:check`, `api-report`).
- Skills: `codebase-design` for vocabulary, `grilling` and `domain-modeling` for grilling tickets. Terms live in `CONTEXT.md`.
- Line references in tickets come from a read-only survey of `eeea303`. Check them before relying on them.

## Decisions so far

- One shared overlay-writing loop: dropped before ticketing. Only about 40 to 50 of roughly 810 lines repeat, and a shared module would need per-entity hooks nearly the size of each writer.

## Not yet specified

- Build tickets for the precedence owner and the source adapters. Their grilling tickets add them.

## Out of scope

- One overlay-writing loop (see Decisions so far).
