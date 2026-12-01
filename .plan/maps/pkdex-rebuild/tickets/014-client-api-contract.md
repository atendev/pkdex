---
type: grilling
blocked_by: [006-id-scheme, 013-distribution-shape]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:11:48Z
assets: [014-client-api-grilling.md, 014-client-api-contract-report.md]
---

# Client API contract

## Question

What does the runtime client promise?
- sync vs async (lazy loading)
- unknown-ID behavior (throw vs undefined)
- filter semantics (OR within an array, AND across fields, negation, case)
- ID typing (today the branded IDs collapse to `never`)
- immutability of returned objects
- supported runtimes, and a truthful `engines` value

Evidence: [04-packaging-api.md](../assets/review/04-packaging-api.md), [05-tests-docs.md](../assets/review/05-tests-docs.md).

## Answer

Decided in auto mode over three grilling rounds. The main thread wrote the questions, and a Sonnet grilling subagent answered them. The full log is in [014-client-api-grilling.md](../assets/014-client-api-grilling.md). New terms are in [CONTEXT.md](../../../../CONTEXT.md). Full reasoning: [decision report](../assets/014-client-api-contract-report.md).

**Loading: async only.** Every lookup returns a Promise and reads only the files it needs from the data tree. Sync access is outside the contract. Per-entity files make every read lazy anyway, browsers and edge need async, and one contract can't drift into two. Concurrent reads of one file share one load.

**Client and data source.** `createDex(options?)` returns a client, and several clients can coexist. Options are checked synchronously at creation, and a malformed option or unknown key throws `bad-argument`. No I/O happens at creation.
- Default data source, chosen by export condition: `node` (Node, and Bun and Deno, which also resolve it) reads the installed package's `data/` through `new URL('../data/', import.meta.url)`. `default` fetches from jsDelivr pinned to the exact package version baked in at build (`pkdex@<version>`), never a floating tag.
- A custom `dataSource` is a base URL string or a reader `{ read(path): Promise<string | undefined> }`. The reader is the single seam for mirrors, the release zip and test fixtures. Its `undefined` means only "file missing".
- `spriteBase` overrides the sprite base URL.
- `cache: false` turns off the parsed-file cache, but concurrent loads still share one read.

**Surface.** Each type has a plural namespace with the same verbs: `species`, `formes`, `moves`, `items`, `abilities`, `pokedexes`, `locations` and `locationAreas`, plus the closed sets `types`, `natures`, `games`, `versionGroups`, `generations` and `learnMethods`. Each namespace has `get(id)` and `list(filter?)`. A closed-set `list()` takes no filter. Closed sets are read from the data tree, not compiled into constants, so they follow the data version. Other calls:
- `formes.get` reads the forme from its species file, which costs one species-file read. `formes.species(formeId)` returns the species ID.
- `machines.get(versionGroup, moveId)` returns the machine item ID.
- `meta()` returns `meta.json`.
- `isId(s)` tests the ID pattern without a lookup.
Everything public, including the types, comes from the main entry `pkdex`.

**Not found and errors.**
- A `get` for an ID that is not in the type's index resolves to `undefined`. That covers a string that fails the ID pattern. Every type follows this one rule, decided from the index, never from a 404.
- `PkdexError extends Error` carries `code`, `path?` and `cause?`. The codes:
  - `load-failed`: I/O or network failure, or a file the index promises is missing.
  - `bad-data`: unparsable or malformed data.
  - `schema-mismatch`.
  - `bad-argument`: misuse a type can't catch, such as an unknown version group or game ID, or a filter on an unknown field. It throws for sync misuse, rejects for async misuse, and has no `path`.
- There is no `getOrThrow` twin.
- Every async call takes `{ signal }`. An abort rejects that call with the signal's reason and never cancels a shared load other callers wait on. Failed loads are not cached.

**Input matching.** Lookups take exact canonical IDs: no case folding, no trimming and no name matching, because display names aren't unique keys. Source IDs resolve only through `<type>.bySource({ showdown } | { pokeapi })`, which takes exactly one key. It returns a readonly array of canonical references in index order, `[]` when nothing matches. It is an array because a crosswalk `split` gives several records one `sourceIds.pokeapi` (`embody-aspect`). Only shipped `sourceIds` resolve, so non-primary merged rows don't. Appearances resolve to pairs.

**Appearances** are always the pair: `appearance(formeId, appearanceId)` as arguments and `{ forme, appearance }` in results. No joined string is accepted. A dash join is ambiguous, and any other separator is a second spelling with no gain.

**Filters** run only on `index.json` summaries, so a filter never loads entity files.
- One field takes one of these forms:
  - a scalar: equals.
  - a non-empty array: any of. An empty array is a compile error and matches nothing at runtime.
  - `{ not: scalar | array }`: none of.
  - `{ all: array }`: contains every value, on array-valued fields such as `types`.
  - `{ min?, max? }`: inclusive, on numeric fields. `min > max` is `bad-argument`.
- Fields combine with AND. There is no OR across fields.
- Matching is exact and case-sensitive. `false` and `0` are values. `undefined` means no filter on that field.
- An unknown field is a compile error and a runtime `bad-argument`, so a typo never silently matches everything.
- Results come back in index order. `list` returns all matches with no pagination, since the largest index, items, is about 2,100 entries (the [Distribution shape](./013-distribution-shape.md) file-count estimate) and loads once.

**Index fields** (handed on by Distribution shape). An index carries the ID, the display name, `sourceIds`, and exactly the fields its filter accepts. The filter type is derived from the index type, so a field is filterable if and only if it is in the index. The Field inventory ticket, decided in parallel, owns final field names. This answer assumes these minimums, and the field inventory adds an index field only with a stated filter use:
- species: nationalDex, generation, forme IDs.
- formes: species, kind, battleOnly, types, abilities, availability.
- moves: type, category, power, accuracy, pp, plus generation if the field inventory keeps it.
- items: category. abilities: generation. pokedexes: region. locations: region. evolution chains: species IDs.

**Returned objects.** Each parsed file is deep-frozen once when it is cached, and every result is typed `DeepReadonly`. List results are fresh arrays of frozen records. The docs point to `structuredClone` for a mutable copy. A freeze costs once per file. Without it, one caller's mutation would silently corrupt every later read.

**ID typing.** Plain named aliases such as `type FormeId = string`. No brands, because today's brands collapse to `never` and force casts. No generated literal unions either, because they tie the `.d.ts` to each data release.

**Learnsets.** `learnsets.get(formeId, { versionGroup?, method?, includeEvents?, signal? })` resolves to `undefined` for an unknown forme. Otherwise it returns `{ forme, versionGroup, borrowedFrom?, records }`.
- With no `versionGroup`, the Learnset model's default order picks the first group with owned or borrowed data, never `champions`, and `versionGroup` names it. It is `null` only when no group outside Champions has data, and then `records` is empty.
- An explicit `versionGroup` never falls back. With no data the result is `{ versionGroup: <given>, records: [] }`. An explicit `champions` is allowed. An unknown group ID is `bad-argument`.
- `records` are rebuilt from the file's tuples as `{ move, method, level?, order?, enhancementLevel?, machine? }`. `machine` is joined from `machines.json` for method `machine`. `borrowedFrom` is set when the group is a borrowed copy.
- `method` takes the filter forms.
- `includeEvents: true` adds `{ move, method: 'event', event: { forme, index }, generation }` records. It is off by default, because events have a generation and no version group. `method: 'event'` without it is `bad-argument`.
- `learnsets.versionGroups(formeId)` lists the groups with data. All groups are never returned at once.

The reverse lookup is `moves.learners(moveId, { versionGroup?, method?, includeEvents? })`. It reads `move-learners` and follows the same group rules, returning `{ versionGroup, formes: { [method]: formeId[] }, events? }`, or `undefined` for an unknown move.

**Encounters.** `encounters.forForme(formeId, { game? })` resolves to `undefined` for an unknown forme. Otherwise it returns one block per game in `games.json` order, or only the given game: `{ game, coverage: 'none' | 'partial' | 'present', notes?, encounters }`. It never returns a bare list. `none` carries `notes` when the data gives a reason. `encounters.forSpecies(speciesId, …)` merges its formes' blocks per game, and each encounter names its forme. An unknown `game` is `bad-argument`.

**Sprites.**
- `sprites.url(subject, { set, variant })` resolves to `{ url, set, variant }`, or `undefined` when the stem is absent. The subject is a forme ID, a `{ forme, appearance }` pair or `{ item }`.
- `sprites.first(subject, [{ set, variant }, …])` takes a non-empty tuple and returns the first present entry with its set and variant. This is the only precedence helper, and it is caller-ordered, within the no-fallback rule.
- `sprites.list(subject)` returns every present entry.
- Presence comes from shipped stems and never from a request.
- The default base is `https://raw.githubusercontent.com/PokeAPI/sprites/<sprite commit>/sprites/`, with the commit taken from `meta.json`. A custom `spriteBase` replaces only the base.

**Evolution.** `evolution.chain(speciesId)` reads `species-chain.json` and then the chain file. `evolution.evolvesInto(forme)` returns the edges that start at a forme, and `evolution.evolvesFrom(forme)` the edges that end at it. Both are derived in the client, accept appearance pairs, and return `[]` for a forme with no edges or `undefined` for an unknown forme.

**Cache.** Each client keeps an unbounded cache of parsed files. The whole tree is 30 to 50 MB unpacked by the [Distribution shape](./013-distribution-shape.md) estimate, which bounds the cache. `clearCache()` drops it, cached `meta.json` included. In-flight loads finish for their callers but aren't stored. There is no `dispose`.

**Version check** (assumes Release and versioning makes `schemaVersion` an integer that changes on any schema change). The client embeds the `schemaVersion` it was built for. Its first load reads `meta.json` once, and a mismatch rejects every call with `schema-mismatch`. In 0.x the check is equality only. A custom source carrying another `dataVersion` of the same schema is allowed. `meta()` exposes `dataVersion`, because event references are valid only within one data version.

**Runtimes and package.**
- ESM only. `exports` has `"."` (`types` first, then `node`, then `default`), `"./data/*"` and `"./package.json"`. There are no per-dataset subpaths and no deep `dist/` imports. `"sideEffects": false`. No JSON import attributes anywhere. CommonJS users go through `require(esm)`.
- Supported in 0.x: Node 22.12 and later, the only tested runtime. Node 20 reached end of life on 2026-04-30 per the Node.js release schedule (nodejs.org/en/about/previous-releases), and 22.12 is the first 22.x with `require(esm)` unflagged (Node 22.12.0 release notes). `engines` is `{ "node": ">=22.12" }`. Other runtimes with `fetch` and ES2022 (Bun, Deno, browsers, workers) are best effort until a test runs on each. Bun and Deno resolve the `node` condition, so they read the package's `data/` through their `node:fs` support rather than fetching. Browsers and workers take `default` and fetch.

**Public API tests** (handed on by Pipeline):
- (A) Behavior tests run against a small fixture tree through the reader seam. They cover not-found, filters, learnset rebuild and default scope, borrowed copies, the machine join, encounter coverage, sprite URLs, freezing and abort.
- (B) Type tests compile a consumer file with `tsc --noEmit`, using `@ts-expect-error` for rejected filters and unknown fields.
- (C) A committed declaration report surfaces any public type change. Release and versioning picks api-extractor or a `.d.ts` snapshot, and the semver bump.
- (D) The packed-artifact smoke test, owned by Distribution shape, imports from the tarball on Node 22.12 and the current LTS and reads one real file through `node`.
- (E) The `default` condition is tested with a mocked `fetch` over the fixture tree.

**Assumptions.** Release and versioning: integer `schemaVersion`, the semver rule for a declaration change, and where the tests run in CI. Field inventory: index field names and the event fields in learnset records.

**Excluded:** a sync API or sync Node entry, the static `Dex` class, a global configured instance, a CDN-only or required data source, floating CDN tags, `OrThrow` twins, case folding, name matching, joined appearance strings, OR across fields, empty-array-as-no-filter, filters that load entity files, runtime clones, brands, literal ID unions, an LRU, an async `createDex`, per-dataset subpaths, a CJS build, Node 20 support, and claiming Bun, Deno or browsers as supported before they are tested.

Timing: wall 6m, active 6m, user 0s, wait 0s, blocked 0s | grill 3m, implement 50s, audit 1m (2 rounds) | tools 59 (13 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 140k | cost $2.65 opus-5-5 + $0.01 haiku-5-5 + $0.23 sonnet-5-5
