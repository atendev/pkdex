# pkdex rebuild

## Destination

A settled rebuild spec at `spec.md` in this folder. It covers the data model, ID scheme, sources, pipeline, validation, distribution, client API and release policy, so implementation can start with nothing left to decide. The data is a Gen 9 snapshot, and the schema leaves room to add per-gen values later without breaking.

## Notes

- Review evidence lives in [assets/review/](./assets/review/). Start with [00-summary.md](./assets/review/00-summary.md). Tickets cite these files.
- This map produces decisions, not code. The exception is bug fixes that need no decision, which may land on their own commits at any time:
  - learnset `E` decoded as `event`, `R` as `reminder`, `D` as `form-change` (`scripts/build/learnsets.ts:21-31`)
  - the `-ice` suffix rule (`scripts/build/supplement.ts:22`)
  - the "Erattic" typo
  - the `gimmmighoul-coins` typo
  - item tags loaded without `await`
  - `Dex.load()` in the README
- The schema may break freely. Nothing depends on pkdex yet, and the version stays 0.x until the spec is implemented.
- Data is a latest-gen (Gen 9) snapshot. Per-gen values are a later effort, but every schema decision must leave room for them.
- Source policy: @pkmn (Showdown) for battle data, PokeAPI for game data. Bulbapedia is dropped (see Decisions so far).
- Release decisions are in scope (licensing, distribution, versioning). The release itself is not.
- Skills: `grilling` and `domain-modeling` for grilling tickets. Consult `why` and `blast-radius` when a decision changes IDs or phase order. Record resolved terms in `CONTEXT.md` at the repo root.

## Decisions so far

- [Bulbapedia dependency audit](./tickets/001-bulbapedia-dependency.md): drop Bulbapedia. PokeAPI's form-level evolution fields and @pkmn `prevo`/`evoCondition` cover everything it supplied.
- [PokeAPI coverage and limits](./tickets/002-pokeapi-coverage.md): GraphQL covers the whole snapshot if paged past its silent 100k-row cap. Encounters exist only for Gen 1 through SwSh. Null sprite keys mean the file doesn't exist. CI can watch `/api/v2/meta`.
- [Data licensing for redistribution](./tickets/003-data-licensing.md): code stays MIT. Data needs a NOTICE crediting PokeAPI (BSD-3) and @pkmn (MIT). Flavor text and sprites are Nintendo/TPC content shipped by tolerance. Copied Bulbapedia prose can't ship.
- [Domain model and vocabulary](./tickets/004-domain-model.md): Species, Forme and Appearance replace the flat record. @pkmn decides which formes exist. Each forme has a kind and a battle-only flag derived from `revertsTo`, and holds complete battle data with no placeholders (ADR 0001). Future and LGPE content ship, marked by one Availability enum. Per-gen values arrive later as generation overlays.
- [Fetch the full PokeAPI learnset set](./tickets/005-full-learnset-fetch.md): all 665,810 rows came back in 16 paged GraphQL calls, covering 1,317 of 1,351 pokemon and all 1,025 species. The current format would be 169 MB pretty or 81 MB minified. 47 pkdex keys get no rows because base-form names don't match, which the ID scheme ticket owns. `fetchLearnsetSupplements` now pages, so a data rebuild before the learnset model ticket settles would write the 169 MB file.
- [Locations scope](./tickets/011-locations-scope.md): ship encounters for every version PokeAPI has rows for. Location, Location area and Encounter are separate entities, with one game per encounter. Each game gets an encounter coverage status (`none`, `partial` or `present`) with cited gaps, so a lookup can tell "no data" from "not found here".

- [Canonical ID scheme](./tickets/006-id-scheme.md): IDs are pkdex-owned kebab slugs (`^[a-z0-9]+(-[a-z0-9]+)*$`) from the @pkmn name, or the PokeAPI name when @pkmn lacks the entity. The default forme takes the species ID. Appearances are (forme, appearance) pairs. Records ship `sourceIds.showdown` and `sourceIds.pokeapi`. PokeAPI rows go through exact match or a checked-in crosswalk (map, appearance, merge, split, drop). Unresolved references fail the build. The legacy sluggers are deleted.
- [Learnset model](./tickets/007-learnset-model.md): PokeAPI is the only source of learn records, scoped per version group with all 27 groups shipped and PokeAPI method names (TM/HM/TR is a machine attribute). A forme owns or borrows its learnset through `revertsTo`/`changesFrom` and never falls back to the default forme. @pkmn supplies event distributions and a report-only Gen 9 cross-check.
- [Evolution model](./tickets/008-evolution-model.md): a chain record keyed by the root species holds a flat list of forme-to-forme evolutions, and either end may name an appearance. Each evolution has OR-ed methods, each a PokeAPI event plus AND-ed typed conditions from a closed set. Every PokeAPI row ships with its version groups and a `current` flag. References are canonical IDs checked at build time, there is no free text, and edges are checked against @pkmn `prevo`.

## Not yet specified

- Move data gaps. Self stat changes are dropped, max-move ids are invented, and Cut and V-create are missing. This is partly field inventory and partly obvious fixes.
- Docs set for a public release: README rewrite, schema docs, provenance per field, known limitations, CONTRIBUTING. It's shaped by the distribution and release tickets.
- Pokédex coverage. Check regional dex numbering and whether Legends Z-A dexes belong in the snapshot.

## Out of scope

- Per-gen values (types, stats and move data by generation). The schema must allow them, but building them is a later effort.
- Full per-game fidelity.
- Publishing the public release itself (npm publish, CDN launch, announcement).
- Implementing the spec. That follows this map.
