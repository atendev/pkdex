# 014 Client API contract: grilling log

Auto mode. The main thread writes each round's questions, options and a recommendation. A Sonnet grilling subagent decides. Settled inputs come from the Canonical ID scheme, Learnset model, Evolution model, Locations scope, Sprite model, Pipeline and Distribution shape answers, and from [04-packaging-api.md](./review/04-packaging-api.md) and [05-tests-docs.md](./review/05-tests-docs.md).

## Settled inputs

- Data ships as one `data/` tree: per-entity JSON files plus an `index.json` per keyed type, small closed sets as single files, precomputed indexes (`forme-species`, `species-chain`, `move-learners/{move}`, `forme-encounters/{forme}`), `machines.json`, `meta.json` (`schemaVersion`, `dataVersion`, sources, sprite commit), `manifest.json`. No whole-dataset files. The `pkdex` npm package carries `dist/` and `data/`; jsDelivr serves the same tree at `cdn.jsdelivr.net/npm/pkdex@<version>/data/...`.
- IDs are kebab slugs `^[a-z0-9]+(-[a-z0-9]+)*$`, one namespace per entity type. Appearances are (forme ID, appearance ID) pairs. Records carry `sourceIds.showdown` and `sourceIds.pokeapi`.
- Learnset files store tuples; machines are joined from `machines.json`; borrowed groups ship as marked copies. A lookup with no version group uses the fixed default order (`scarlet-violet`, `legends-za`, then newest first, never `champions`) and names the group it used.
- Event distributions sit on formes, referenced by (forme, list index), valid only within one `dataVersion`.
- Encounter lookups carry a per-game coverage status (`none`, `partial`, `present`) and never return a bare empty list.
- Sprites store stems; URL = base + folder + stem + extension. Default base is `raw.githubusercontent.com/PokeAPI/sprites/<sprite commit>/sprites/`, overridable. No fallback; any precedence helper reports the set and variant it returned.
- Evolution chain files are keyed by root species; formes carry no prevo/evos, clients derive them.
- Today's client (to be replaced): a static `Dex` class, sync, eager import of 72 MB of JSON via import attributes, branded IDs that collapse to `never`, AND-only array filters, mixed `undefined`/`null`/`[]`/`""` not-found results, case folding on some getters only, getters return shared mutable module objects, `engines: node >=18` false (fails on 18.0-18.19 and 20.0-20.9), exports map has no `default` condition and no data subpath.

Parallel tickets: Release and versioning (015) and Field inventory (017). Where a decision depends on them, the answer states an assumption.

## Round 1

Q1. Loading model.
- A. Async only. Every lookup returns a Promise and loads the files it needs lazily, from the package's `data/` in Node or over `fetch` elsewhere.
- B. Sync in Node (lazy `readFileSync`), plus a separate async remote client for browsers and edge.
- C. Async core plus a sync Node-only entry.
Recommendation: A. Per-entity files make every read lazy anyway. One contract can't drift into two, browsers and edge need async, and Node `fs/promises` reads of KB-sized files cost little. ESM top-level await covers scripts.

Q2. Client shape and data source.
- A. A factory `createDex(options?)` returning a client object, with `options.dataSource` (default per runtime) and `options.spriteBase`. Several clients can coexist (tests, mirrors).
- B. Module-level functions with one hidden global instance and a `configure()` call.
- C. Keep the static `Dex` class.
Sub-choice for the default source: (i) Node reads the installed package's `data/` via `new URL('../data/', import.meta.url)`; other runtimes fetch from jsDelivr pinned to the package's own exact version (`pkdex@<version>`); selected through the `node` and `default` export conditions. (ii) Always fetch from the CDN. (iii) No default; the caller must pass a source.
Recommendation: A with (i). Also accept a custom source as either a base URL string or a `{ read(path): Promise<string | undefined> }` reader, so mirrors, the release zip and test fixtures plug in.

Q3. Unknown-ID behavior.
- A. `get` resolves to `undefined` when the ID is not in the type's index. Load failures (I/O, network, bad JSON) reject.
- B. Throw a NotFound error.
- C. Both: `get` returns undefined; `require`/`getOrThrow` throws.
Recommendation: A. One rule for every type, decided from the index so it never depends on a 404. An `OrThrow` twin doubles the surface for a one-line caller check.

Q4. Input matching.
- A. Exact canonical IDs only. No case folding, no trimming, no name matching. A string that fails the ID pattern resolves to `undefined` like any other unknown ID.
- B. Normalize inputs (lowercase, `toId`) before lookup.
- C. Exact IDs in `get`, plus explicit resolvers: `resolve(type, { showdown | pokeapi | name })` backed by fields in each `index.json`.
Recommendation: A for `get`, plus C's resolver for source IDs only (`showdown` and `pokeapi`), because the ID scheme ships them for exactly that join. Name matching stays out: display names are not unique keys and are not normalized across sources.

Q5. Appearance references.
- A. Pass the pair: `appearance(formeId, appearanceId)`; returned references are `{ forme, appearance }` objects.
- B. Also accept a joined string with a separator outside the ID alphabet (`vivillon/icy-snow` or `vivillon:icy-snow`).
- C. Accept a dash-joined string (`vivillon-icy-snow`).
Recommendation: A. C is ambiguous because forme IDs contain dashes. B adds a second spelling that every consumer must learn for no capability gain.

Q6. Filter semantics. Filters run on `index.json` summary fields only, so a filter never loads entity files.
- Value forms per field: a scalar (equals), an array (any of: OR), `{ not: scalar | array }` (none of), and for array-valued fields such as `types`, `{ all: array }` (contains every value). Numeric fields take `{ min?, max? }`, inclusive.
- Fields combine with AND. No OR across fields; callers union two calls.
- Matching is exact and case-sensitive; filter values are canonical IDs or enum values.
- Booleans compare with `===`, so `false` filters. `0` is a value, never "unset". `undefined` means no filter on that field.
- Empty array: (a) matches nothing, and the type requires a non-empty tuple so it is a compile error; (b) means no filter; (c) throws.
Recommendation: the forms above with (a).

Q7. Returned objects.
- A. Deep-frozen at load (once per cached file) and typed `DeepReadonly`.
- B. Readonly types only, no runtime freeze.
- C. Return fresh clones.
Recommendation: A. The client caches parsed files and hands the same objects to every caller; freezing is a one-time cost per file and turns accidental mutation into an error instead of silent corruption of every later read.

Q8. ID typing.
- A. Plain named aliases (`type FormeId = string`), used for documentation in parameters and record fields. No brands, no literal unions.
- B. Single-key brands on returned records, plain `string` parameters.
- C. Generated literal unions of every real ID (with a `string & {}` escape).
Recommendation: A. Unknown IDs already resolve to `undefined`, so brands buy no safety and force casts (today's brands collapse to `never`). Literal unions tie the `.d.ts` to each data release, so a new item becomes a types change, and they add tens of KB of declarations.

Q9. Runtimes, module format and `engines`.
- Module format: ESM only. The `exports` map: `"."` with `types` first, then a `node` condition (filesystem source) and `default` (fetch source); `"./data/*"` raw files; `"./package.json"`. CommonJS users load it through `require(esm)`.
- Supported runtimes: Node active and maintenance LTS lines from 22.12 (Node 20 reached end of life on 2026-04-30; 22.12 is the first 22.x with unflagged `require(esm)`), current Bun, Deno 2, and browsers and workers with `fetch` and ES2022.
- `engines`: `{ "node": ">=22.12" }`. A runtime is listed as supported only when a test runs on it.
- No JSON import attributes anywhere.
Alternatives: support Node 20.19+ (EOL, not testable against security releases); ship a CJS build (doubles the artifact for a shrinking audience).
Recommendation: as listed.

### Round 1 decisions (grilling subagent)

- Q1: A, async only. Sync access is out of contract. In-flight loads are memoized, so concurrent reads of one file load it once.
- Q2: A with (i). The CDN default pins the exact version baked in at build, never a floating tag. A custom source is a base URL string or a `{ read(path) }` reader, the single seam for tests. The reader's `undefined` means "file missing" only. An ID absent from the index is `undefined` at the API. A file the index promises but the source lacks is a load error.
- Q3: A. `PkdexError` with a `code` (`load-failed`, `bad-data`, `schema-mismatch`). No `OrThrow` twin.
- Q4: A for lookups, plus an exact-match source resolver for `showdown` and `pokeapi` only. No name matching. Round 2 settles one result or several.
- Q5: A. Pairs and `{ forme, appearance }` objects everywhere.
- Q6: Forms as recommended with (a). Also: unknown filter fields are rejected at compile time and at runtime; `{ not }`/`{ all }` and a bare value are exclusive on one field; results come in index order; `min > max` is an error.
- Q7: A. Deep-frozen, `DeepReadonly`. List results are fresh arrays of frozen records. Docs point to `structuredClone` for a mutable copy.
- Q8: A, plus an exported `isId(s)` pattern check.
- Q9: Accept with a change: 0.x supports Node >=22.12 only, tested. Other runtimes with `fetch` and ES2022 are best effort until a test runs on each. Keep `./data/*`; add `"sideEffects": false`.

## Round 2

Fact for Q3: the crosswalk ships `sourceIds.pokeapi` as the primary row only for `merge`, and a `split` gives several records the same `sourceIds.pokeapi` (`embody-aspect` → four abilities). Appearances carry their own `sourceIds`. Showdown IDs are one per record.

Q1. Surface. (A) per-type namespaces with one verb set: `dex.species.get(id)`, `dex.formes.get(id)`, `dex.moves.get(id)`, ..., each with `get`, `list(filter?)`; closed sets (types, natures, games, version groups, generations, learn methods) get `list()` and `get(id)` too. (B) one generic `dex.get(type, id)`. (C) flat methods (`getSpecies`, `getMove`).
Recommendation: A. Types infer per namespace with no overloads, and every type reads the same. `list` returns every matching summary from `index.json` in index order with no pagination: the largest index is about 2,100 items and loads once. `formes` is a view over `species/index.json` plus `forme-species.json`; `formes.get` returns the forme record from its species file.

Q2. Index fields (handed on by Distribution shape). Principle: an index carries the ID, the display name, `sourceIds`, and exactly the fields its `list` filter accepts. The filter type is derived from the index type, so a field is filterable if and only if it is in the index. Proposed minimum, field names assuming the Field inventory ticket keeps them: species (id, name, nationalDex, generation, formes: forme IDs), formes (id, species, kind, battleOnly, types, abilities, availability), moves (id, name, type, category, power, accuracy, pp), items (id, name, category), abilities (id, name, generation), pokedexes (id, name, region), locations (id, name, region), evolution chains (id, species IDs). The spec's schema section owns the final list once Field inventory settles names.
Alternatives: (B) mirror every scalar field of the record; (C) ID and name only, filters load entity files.
Recommendation: A.

Q3. Source resolver result. (A) Always a readonly array of canonical references, empty when none: an ID for most types, a `{ forme, appearance }` pair for appearances. (B) One reference or `undefined`, and throw on a split. Only shipped `sourceIds` resolve; non-primary merged rows don't.
Recommendation: A. A split is real data, not an error. Name: `dex.<type>.bySource({ showdown } | { pokeapi })`.

Q4. Learnsets. `dex.learnsets.get(formeId, { versionGroup?, method?, includeEvents? })` resolves to `undefined` for an unknown forme, else `{ forme, versionGroup, borrowedFrom?, records }`. `versionGroup` is the group used: the given one, or the default-order pick, or `null` when the forme has no learnset outside Champions (records then empty). `records` are rebuilt from tuples into `{ move, method, level?, order?, enhancementLevel?, machine? }`, with `machine` joined from `machines.json` for method `machine`. `borrowedFrom` is present when the group is a borrowed copy. `method` filters with the Q6 forms. `includeEvents: true` appends `{ move, method: 'event', event: { forme, index }, generation }` records; off by default, because events carry a generation and no version group. `dex.learnsets.versionGroups(formeId)` lists the groups with owned or borrowed data. Reverse: `dex.moves.learners(moveId, { versionGroup?, method? })` resolves to `{ versionGroup, formes: { method: formeId[] }, events }` from `move-learners`, with the same default-order rule per move. Alternatives: return all groups at once; put event records in by default.
Recommendation: as written.

Q5. Encounters. `dex.encounters.forForme(formeId, { game? })` resolves to `undefined` for an unknown forme, else one block per game in `games.json` order (or only the given game): `{ game, coverage: 'none' | 'partial' | 'present', notes?, encounters }`. A game with `none` has empty `encounters` and its status says why. `dex.encounters.forSpecies(speciesId, ...)` merges its formes' blocks per game, each encounter naming its forme. `dex.locations.get` and `dex.locationAreas.get` read the location files.
Recommendation: as written.

Q6. Sprites. `dex.sprites.url(subject, { set, variant })` resolves to `{ url, set, variant }` or `undefined` when absent. `subject` is a forme ID, a `{ forme, appearance }` pair, or `{ item }`. `dex.sprites.first(subject, [{ set, variant }, ...])` returns the first present entry with its set and variant, or `undefined`. `dex.sprites.list(subject)` returns every present entry. Base: `createDex({ spriteBase })`, default the pinned PokeAPI raw URL at the sprite commit from `meta.json`.
Recommendation: as written.

Q7. Evolution and links. `dex.evolution.chain(speciesId)` resolves through `species-chain.json` to the chain record. `dex.evolution.from(formeId)` and `dex.evolution.to(formeId)` return the chain's edges ending or starting at that forme (or appearance pair), derived in the client. `dex.formes.species(formeId)` returns the species ID. Alternative: chain only, callers derive edges.
Recommendation: as written. These are thin, tested derivations of data the evolution model already ships.

Q8. Cache, lifecycle, cancellation. Per-client unbounded cache of parsed files (the full tree is 30 to 50 MB), `dex.clearCache()` to drop it, no `dispose`. Every async method takes an optional `{ signal }` (AbortSignal); an abort rejects that call only and never poisons the shared in-flight load for other callers. Failed loads are not cached. Alternatives: LRU with a byte budget; no cache.
Recommendation: as written, plus `createDex({ cache: false })` for one-shot tools.

Q9. Version check (assumes the Release and versioning ticket makes `schemaVersion` an integer that changes on any schema change). The client embeds the `schemaVersion` it was built for. On first load it reads `meta.json`; a mismatch rejects every call with `schema-mismatch`. `dex.meta()` returns `meta.json`. A custom source pointing at another data version of the same schema is allowed.
Recommendation: as written.

Q10. Public API tests (handed on by Pipeline). (A) Behavior tests run the client against a small fixture tree through the `read` seam: not-found, filters, learnset rebuild and default scope, borrowed copies, machine join, encounter coverage, sprite URLs, freezing, abort. (B) Type tests: a consumer file compiled with `tsc --noEmit` using `@ts-expect-error` for rejected filters and unknown fields. (C) A declaration report (`api-extractor` or a `.d.ts` diff) committed so any public type change shows in review; the Release ticket decides the semver bump it triggers. (D) The packed-artifact smoke test (Distribution shape owns it) imports `pkdex` from a tarball under Node 22.12 and the current LTS and reads one real file through the `node` condition.
Recommendation: all four.

### Round 2 decisions (grilling subagent)

- Q1: A. Plural namespaces everywhere (`locationAreas` too). `list` is async like every call. `formes.list` runs on the forme summaries; `formes.get` costs one species-file read, documented.
- Q2: A. Filterable if and only if in the index. Field inventory adds an index field only with a stated filter use. Add `generation` to the moves index if field inventory keeps it.
- Q3: A. `bySource` takes exactly one of `showdown` or `pokeapi` (compile error and `bad-argument` otherwise). Unknown source ID gives `[]`. Index order. New error code `bad-argument` for misuse a type can't catch.
- Q4: Accepted with fixes. An explicit `versionGroup` never falls back: no data gives `{ versionGroup: given, records: [] }`. Unknown version group ID is `bad-argument`. Explicit `champions` allowed. `null` only when no non-Champions group has data. `method: 'event'` without `includeEvents` is `bad-argument`. `learners` follows the same rules, `undefined` for an unknown move, events only with `includeEvents`. Never all groups at once.
- Q5: Accepted. `forSpecies` gives `undefined` for an unknown species. Unknown `game` is `bad-argument`. `none` carries `notes` when the data has a reason.
- Q6: Accepted. `url` decides presence from shipped stems, never a request. `first` takes a non-empty tuple. `spriteBase` changes only the base. Set and variant types are the closed vocabularies.
- Q7: Accepted, renamed: `evolution.evolvesInto(forme)` (edges starting there) and `evolution.evolvesFrom(forme)` (edges ending there). `[]` for a forme in no edge, `undefined` for an unknown forme. Pairs accepted. `formes.species` gives `undefined` for an unknown forme.
- Q8: Accepted. `clearCache()` lets in-flight loads finish for their callers without storing them. `cache: false` still dedupes concurrent loads. Cached `meta.json` clears too.
- Q9: Accepted. Equality only in 0.x. Checked once per client; a failed `meta.json` load is not cached. `dex.meta()` exposes `dataVersion` for event references.
- Q10: All four plus (E): a test of the `default` export condition with a mocked `fetch` against the fixture tree. Release and versioning picks api-extractor or a `.d.ts` snapshot for (C).

## Round 3

Q1 other namespaces' surface, Q2 the `PkdexError` shape, Q3 `createDex` option validation, Q4 entry points. Options and recommendations are in the decisions below.

### Round 3 decisions (grilling subagent)

- Q1: Every keyed type and closed set has `get(id)` and `list(filter?)`; closed-set `list` takes no filter. `machines.get(versionGroup, moveId)` gives the machine item ID or `undefined`, and an unknown version group is `bad-argument`. `meta()` resolves to `meta.json`. Closed sets stay in the data tree, not constants, so they track the data version.
- Q2: `PkdexError` with `code`, `path?`, `cause?`. Aborts reject with the signal's reason. `bad-argument` throws for sync misuse and rejects for async misuse, without `path`.
- Q3: Options validated synchronously at creation, unknown keys throw, no I/O at creation, schema check on first load. An async `createDex` would break `const dex = createDex()` at module level.
- Q4: One main entry plus `./data/*` and `./package.json`. No deep imports of `dist/`.

Remaining questions: none.
