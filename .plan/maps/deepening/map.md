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
- [Give presence rosters one type and one placement rule](./tickets/001-roster-type-and-placement-rule.md) — `entityGate.ts` provides the roster types and `hasSpeciesPlace`; the types are declared in `src/` because the library cannot import from `scripts/`; built data unchanged.
- [What does a source adapter own?](./tickets/003-one-adapter-per-source.md) — each of the ten single-value fetched sources gets one adapter that declares its names, `fetch`, `check` and `record`. A fake replaces `fetch` whole, PokeAPI stays its own module, trust stays in `sourceTrust.ts`, and Serebii is built once from its five cache entries.
- [Does any ability silently keep the current value when `@pkmn` lacks it?](./tickets/005-abilities-missing-from-pkmn.md) — no fix needed: only eight generation 9 `Future` abilities keep the snapshot, as items do, and the kept value is `@pkmn`'s own.

## Not yet specified

- Build tickets for the precedence owner. Its grilling ticket adds them.

## Out of scope

- One overlay-writing loop (see Decisions so far).
