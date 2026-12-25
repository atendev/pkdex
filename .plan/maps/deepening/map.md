# Deepening

## Destination

The build's presence, precedence and source rules each live in one deep module, with no change to the built data unless a ticket says so.

## Notes

- Base branch is `wayfinder/all-generations-master` at `eeea303`, not `main`. This map's master branch, `wayfinder/deepening-master`, is already cut from it.
- Release is on hold. Do not merge to `main`, run `release.yml` or publish.
- CI is billing-blocked: check locally (typecheck, `bun test tests`, `release fingerprint --check`, `docs:check`, `api-report`).
- The main checkout's `.cache/sources` lacks some Bulbapedia, PKHeX wild and Serebii entries. Before a before/after `--offline` comparison, fill a copy of the cache first.
- Skills: `codebase-design` for vocabulary, `grilling` and `domain-modeling` for grilling tickets. Terms live in `CONTEXT.md`.
- Line references in tickets come from a read-only survey of `eeea303`. Check them before relying on them.

## Decisions so far

- One shared overlay-writing loop: dropped before ticketing. Only about 40 to 50 of roughly 810 lines repeat, and a shared module would need per-entity hooks nearly the size of each writer.
- [Give presence rosters one type and one placement rule](./tickets/001-roster-type-and-placement-rule.md) — `entityGate.ts` provides the roster types and `hasSpeciesPlace`; the types are declared in `src/` because the library cannot import from `scripts/`; built data unchanged.
- [What does a source adapter own?](./tickets/003-one-adapter-per-source.md) — each of the ten single-value fetched sources gets one adapter that declares its names, `fetch`, `check` and `record`. A fake replaces `fetch` whole, PokeAPI stays its own module, trust stays in `sourceTrust.ts`, and Serebii is built once from its five cache entries.
- [Does any ability silently keep the current value when `@pkmn` lacks it?](./tickets/005-abilities-missing-from-pkmn.md) — no fix needed: only eight generation 9 `Future` abilities keep the snapshot, as items do, and the kept value is `@pkmn`'s own.
- [Which module owns source precedence for move and forme values?](./tickets/002-precedence-owner-for-move-and-forme-values.md) — `resolveHistory` settles value, source and disagreements for every field more than one source can give, in the ADR 0004 and 0005 order with fill-only sources lowest. Writers add mechanics markers and compare with the snapshot once; no overlay is stale today.
- [Give each fetched source one adapter](./tickets/006-one-adapter-per-fetched-source.md) — the ten fetched sources are one registry in `scripts/pipeline/adapters.ts`, which drives the build, manifest, seeds, fakes and `--refresh` names; built data unchanged.
- [Give the golden fixture build its own cache](./tickets/008-golden-fixture-build-own-cache.md) — `--fixtures` runs use a temporary source cache shared with `build:fixtures` and refuse `--cache`.
- [Build the Serebii value once from its five cache entries](./tickets/007-build-serebii-value-once.md) — the value is assembled once from the five entries, `retrieved` is the newest entry's date, and built data is unchanged.
- [Settle forme and species values in the resolver](./tickets/009-settle-forme-values-in-resolver.md) — `resolveHistory` gives `{ value, source }` for every forme and species field and `buildFormeHistory` reads no source; built data unchanged.
- [Keep fixture golden runs out of the real golden manifests](./tickets/011-golden-manifests-per-run-kind.md) — reproduced (43 shrink errors); `--fixtures` runs keep their manifests in `.cache/golden/fixture-manifests`.
- [Settle move values in the resolver](./tickets/010-settle-move-values-in-resolver.md) — `resolveHistory` picks every multi-source move field (`settleMoves.ts`) and `buildMoveHistory` only writes overlays; built data unchanged.
- [Settle each forme value once, with typed source names](./tickets/012-settle-each-value-once-with-typed-sources.md) — table rows are read once, the resolver settles mechanics markers and snapshot corrections so `buildFormeHistory` only diffs, and sources are one typed union; built data unchanged.
- [Type the pipeline step inputs and load each reader once](./tickets/004-typed-step-inputs-and-shared-readers.md) — `StepData` types every seed and step output and each source reader is built by one step, so `steps.ts` has no `as never`; built data unchanged.
- [Move forme and species settling out of compare.ts](./tickets/014-split-entity-settling-out-of-compare.md) — `settleEntities.ts` holds the forme and species settling and the table reader, and the special ability lookup reuses `pkmnSpecies`; built data unchanged.
- [Derive granularity from the settled sources](./tickets/013-derive-granularity-from-settled-sources.md) — `ownGranularity` derives it in one pass from each settled value's source, with `Settled.own` where the source name can't say; the Z-A and Arceus writer fields now settle in `settleMoves`; built data unchanged.
- [Give Bulbapedia a reader](./tickets/015-bulbapedia-reader.md) — one `Bulbapedia` reader owns page ids, shapes, joins and the missing-page rule, and built data is unchanged.
- [Settle each item price in one place](./tickets/016-settle-item-prices.md) — `settlePrices` holds the price order inside `resolveHistory`, the item writer only compares with the snapshot and `item.price` granularity follows the settled source; built data unchanged.

## Not yet specified

Nothing.

## Out of scope

- One overlay-writing loop (see Decisions so far).
