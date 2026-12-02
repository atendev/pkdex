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

- [Sprite model](./tickets/010-sprite-model.md): PokeAPI/sprites is the only source and host. A sprite exists when the PokeAPI key is non-null and the file is in the tree at a pinned sprite commit. The data stores file stems per (set, variant) under a pkdex vocabulary (set × facing/shiny/female), and URLs are derived. Nothing falls back, and a forme or appearance with no sprite is listed as a sprite gap. Item sprites come from PokeAPI item rows.
- [Pipeline architecture and validation gate](./tickets/012-pipeline-and-validation.md): four stages (fetch, transform, validate, write). Fetch fills a gitignored source cache tracked by a committed source manifest, and transform is a pure step graph over it, so the same cache gives byte-identical output. Any `error` blocks a staged write, and the @pkmn learnset cross-check only reports. Five suites replace the count tests: transform units, a validator over the output, golden records, a determinism check and a `toId` lint. With data out of git, the build manifest stays committed and the validator runs on a fresh build.
- [Distribution shape](./tickets/013-distribution-shape.md): one `data/` tree ships in the `pkdex` npm package, jsDelivr serves it from the tarball at version-pinned URLs, and a release zip carries the same bytes. There is no Pages site, no version in the path, and data leaves git. Files are per entity with an `index.json` per type. Learnsets are grouped per forme (9.4 MB minified) with marked borrowed copies, and `machines.json` is separate. Indexes cover move-learners, forme-species, species-chain and forme-encounters. The build fails on any file over 1 MB or a tree over 100 MB.

- [Client API contract](./tickets/014-client-api-contract.md): an async `createDex` client reads the data tree by export condition (`node` reads files, `default` reads version-pinned jsDelivr) or through a caller's reader. Every type has `get`/`list`, an unknown ID gives `undefined`, and errors are coded `PkdexError`s. IDs match exactly, `bySource` returns arrays and appearances are pairs. Filters run on index fields only. Results are deep-frozen, the package is ESM only with `engines` `>=22.12`, and a committed declaration report surfaces public type changes.
- [Release and versioning policy](./tickets/015-release-and-versioning.md): one `release.yml` (check, build, publish) replaces both workflows and publishes with npm trusted publishing and provenance. Bumps are computed: in 0.x a breaking change (schema fingerprint, `schemaVersion`, removed path or ID, API report, or a `### Breaking (schema/API)` heading) is a minor and anything else a patch. `dataVersion` equals the package version, and release commits store the changelog baseline. A weekly schedule rebuilds on source changes behind a count check. The first release is `0.2.0`, and bad releases are fixed forward.
- [Field inventory per entity](./tickets/017-field-inventory.md): species and forme fields per source with no forme overrides, availability on formes, moves, abilities and items with Gigantamax as past, forme-change triggers from @pkmn plus a 64-entry table with a closed condition enum, and absent values only through exceptions. It also settles the move data gaps.

- [Tag sources](./tickets/009-tag-sources.md): tags come from a source flag or a curated table, never a heuristic. Only species carry tags: PokeAPI `legendary`/`mythical`/`baby`, @pkmn `ultra-beast`, @pkmn `paradox` plus a 4-entry additions table, and `starter` from 27 roots expanded along chains. Pseudo-legendary and the forme tags are dropped. Moves and abilities keep raw @pkmn `flags`, moves gain `gimmick`, and the formes index gains `region`.
- [Copyrighted content and notices](./tickets/016-copyrighted-content.md): Pokédex flavor text is dropped and `flavorText` leaves the Species fields. No field takes its source from game text. Upstream prose ships behind a text redaction list that starts with the Master Ball `desc`. Root NOTICE and LICENSE-DATA are copied into `data/` and checked byte-equal. The license becomes "MIT AND BSD-3-Clause".
- [Item data scope](./tickets/018-item-data-scope.md): every PokeAPI row and every @pkmn item ships (2,241, with a crosswalk of 31 renames and one merge for the duplicate Roseli Berry row). Category and pocket are PokeAPI's own values with no override table. @pkmn supplies name, effect, fling, natural gift, type and users, and `availability` exists only on @pkmn items. Machine items get their move only from `machines.json`, and a missing item sprite goes on the sprite gap list.

- [Public docs set](./tickets/019-public-docs-set.md): the README is rewritten around `createDex`, with tag-pinned links in the packed copy. Schema pages are generated from `@source`-tagged record types, and `docs/limitations.md` mixes prose with release-generated regions. CONTRIBUTING and `docs/maintaining.md` stay in the repo, and only README, CHANGELOG and the notice files ship. ci.yml checks freshness, snippets and links, and release checks the packed README, its snippets and the file list.
- [Pokédex coverage](./tickets/020-pokedex-coverage.md): 34 PokeAPI dexes ship (all but `conquest-gallery`, Legends: Z-A included) with species-only `{species, number}` entries and PokeAPI-name IDs. `pokedex` becomes a closed crosswalk resource. Version groups get a cited `pokedexCoverage` (`present`/`no-dex`/`not-in-sources`), and `indexes/species-pokedexes.json` backs `pokedexes.forSpecies`.
- [Item tags](./tickets/022-item-tags.md): items get no `tags` field. Every current tag maps to `category`, `pocket`, `attributes` or an @pkmn field, or is dropped with a reason. The items index carries `category`, `pocket`, `attributes`, `availability` and `introducedIn`. F-07 is fixed now, and `itemTags.ts` is deleted when the spec is implemented.

- [Assemble the rebuild spec](./tickets/021-assemble-rebuild-spec.md): `spec.md` is written, with 19 sections that each cite their tickets and nine supersessions applied. Three contradictions between Answers became tickets 023 to 025 instead of being settled in the spec.

- [Renames table timing](./tickets/025-renames-table-timing.md): no conflict, since the ID scheme excluded freezing IDs and the release table freezes nothing. `data/renames.json` ships empty from `0.2.0` and is no 1.0 gate. A curated file feeds it, the build flattens and checks it, the client follows it for every entity-ID call, and the bump detector exempts covered IDs and their per-ID files.
- [Prevo egg move resolution](./tickets/024-prevo-egg-move-resolution.md): `learnsets.get` gains `includePrevoEggMoves`. The client walks the forme's Evolutions to the chain root and adds `egg`/`light-ball-egg` records marked `fromPrevo`, read in the result's version group. Nothing new goes in the data tree, `moves.learners` gets no such option in 0.x, and "egg moves on first stage only" applies to Scarlet/Violet only.
- [Default appearance identity](./tickets/023-default-appearance-identity.md): the default appearance exists and supersedes 006's ban. A forme with other appearances lists its base look first as `toId(baseForme)` and points to it with `defaultAppearance`. Its showdown ID is the forme's, its PokeAPI ID comes from 12 crosswalk `appearance` entries, a lookup of that pair returns the forme's sprites, and evolutions name it exactly. Alcremie is left to its own ticket.

- [Alcremie cream and sweet rows](./tickets/026-alcremie-cream-and-sweet-rows.md): Alcremie's nine creams are its appearances and the sweet isn't part of identity. Each cream's seven PokeAPI rows merge through the crosswalk onto its (forme, appearance) pair, with the Strawberry Sweet row as primary. Milcery's 63 rows become nine Evolutions with seven spin methods each, where the sweet is a required `heldItem`. `spin` becomes `{direction?, minSeconds?, belowSeconds?}`, and the other 54 sweet looks ship no sprites or `sourceIds`.
- [Implement the pipeline core](./tickets/027-pipeline-core.md) — four-stage `bun run build` with GraphQL wrapper, `.cache/sources/` cache, step-graph runner, exceptions loader, staged writer and manifests. Two offline builds are byte-identical. Only the source manifest is committed.
- [Implement IDs, crosswalk and schemas](./tickets/028-ids-and-schemas.md) — `toId`, the crosswalk (12 default appearances, 9 Alcremie merges), zod schemas for every entity with JSON Schema export, the section 5.6 integrity pass and a `toId` lint. Legacy slug code is deleted. The old supplement matches fewer rows (forms 1337 to 1262, learn records 610527 to 606492) until 029 completes the crosswalk `map` entries.
- [Restore a green baseline](./tickets/039-green-baseline.md) — `bun` types added, `EggGroup` aligned to shipped values, the generation-filter test kept with a floor of 90. `tsc` and `bun test` are clean.
- [Closing the pokemon-form check for default rows](./tickets/040-pokemon-form-default-rows.md) — a default form row with no exact match or entry inherits its `pokemon` row's resolution through `pokemon_id`, and 54 explicit entries close the rest (Xerneas merge, `vivillon-poke-ball` appearance, 52 drops). Counts: 1,343 default rows (1,236 exact, 14 entry, 93 inherited) and 236 non-default (120 exact, 64 entry, 52 drops). 029 writes `pokemon` entries for 80 listed rows and the seven `minior-<colour>` rows.

## Not yet specified

- Nothing. Every question on the map is resolved.

## Implementation tickets

Spec implementation is split into `task` tickets [027](./tickets/027-pipeline-core.md) to [038](./tickets/038-release-workflow.md), in dependency order: pipeline core, IDs and schemas, core entities, then learnsets, evolutions, sprites and locations/Pokedexes in parallel, then a green-baseline cleanup ([039](./tickets/039-green-baseline.md)), a decision on closing the `pokemon-form` check ([040](./tickets/040-pokemon-form-default-rows.md)), then the validation gate, distribution layout, client API, public docs and release workflow. Publishing the release stays out of scope.

## Out of scope

- Per-gen values (types, stats and move data by generation). The schema must allow them, but building them is a later effort.
- Full per-game fidelity.
- Smogon tiers and format legality ([Field inventory per entity](./tickets/017-field-inventory.md)).
- Publishing the public release itself (npm publish, CDN launch, announcement).
- Implementing the spec is no longer out of scope: tickets 027 to 038 carry it (see Implementation tickets).
