# Client API contract: decision report

Auto mode. The main thread (Opus) wrote three grilling rounds. A Sonnet grilling subagent decided them, and the log is in [014-client-api-grilling.md](./014-client-api-grilling.md). No research subagent ran: the inputs were the earlier tickets' answers and the review files [04-packaging-api.md](./review/04-packaging-api.md) and [05-tests-docs.md](./review/05-tests-docs.md). The council ran in single mode, with the Claude seat on Haiku.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Sync or async | async only; sync Node plus async remote; async core plus sync Node entry | Async only. Sync is out of contract, and concurrent reads of one file share one load | grilling subagent, accepting the main thread and adding the shared-load rule |
| 2 | Client shape and data source | `createDex` factory; global instance with `configure()`; static `Dex` | Factory. `node` reads the package's `data/`, `default` fetches jsDelivr at the exact baked-in version, and a custom source is a URL or a `read(path)` reader | grilling subagent. It added the exact-version pin and the rule that a file missing from the source, when the index lists it, is a load error |
| 3 | Unknown ID | `undefined`; throw; both | `undefined` from the index. `PkdexError` with codes `load-failed`, `bad-data`, `schema-mismatch` and `bad-argument` | grilling subagent. It added the error codes, and `bad-argument` came in round 2 |
| 4 | Input matching | exact; normalized; exact plus resolvers | Exact IDs. `bySource` takes exactly one of `showdown` or `pokeapi`. No name matching | grilling subagent |
| 5 | Source resolver result | array; single or throw on split | Array in index order, `[]` when none, because a `split` is real data | grilling subagent |
| 6 | Appearance references | pair; separator string; dash string | Pair only | grilling subagent |
| 7 | Filter semantics | value forms and the empty-array rule (a, b or c) | Scalar, any-of array, `{not}`, `{all}`, `{min,max}`. AND across fields. Exact, case-sensitive. An empty array is a compile error and matches nothing. Unknown fields are rejected. Index order. `min > max` is an error | grilling subagent. It added unknown-field rejection, the exclusivity of forms, the ordering and the min/max error |
| 8 | Index fields | filter fields only; every scalar; ID and name only | ID, name, `sourceIds` and the filter fields. Filterable exactly when the field is in the index. Minimum lists assume Field inventory names | grilling subagent. It added the rule that a new index field needs a stated filter use |
| 9 | Returned objects | deep-freeze; readonly types only; clones | Deep-freeze once per cached file, `DeepReadonly`, and fresh list arrays | grilling subagent |
| 10 | ID typing | plain aliases; brands on outputs; literal unions | Plain aliases plus `isId` | grilling subagent. It added `isId` |
| 11 | Runtimes and `engines` | Node 22.12+ with others claimed; Node 20.19+; a CJS build | ESM only. Node `>=22.12` is the only tested runtime, and the others are best effort. `sideEffects: false` | grilling subagent. It narrowed the support claim to tested runtimes |
| 12 | Surface | per-type namespaces; generic `get(type, id)`; flat methods | Plural namespaces with `get` and `list`. Closed sets are read from the data tree. `machines.get` and `meta()` | grilling subagent |
| 13 | Learnsets | as proposed; all groups at once; events by default | One group per call. An explicit group never falls back. Unknown group is `bad-argument`. Events are opt-in. `learners` follows the same rules | grilling subagent. It added the no-fallback and `bad-argument` rules |
| 14 | Encounters | per-game blocks with coverage | Accepted. Unknown game is `bad-argument`, and `none` carries notes | grilling subagent |
| 15 | Sprites | `url`, `first` and `list` with an overridable base | Accepted. Presence comes from stems and never from a request. `first` takes a non-empty list | grilling subagent |
| 16 | Evolution helpers | chain plus derived edges; chain only | Chain plus `evolvesInto` and `evolvesFrom`. It renamed `from`/`to` because the names were ambiguous | grilling subagent |
| 17 | Cache | unbounded with `clearCache`; LRU; none | Unbounded, `clearCache`, `cache: false` still shares loads. No `dispose` | grilling subagent |
| 18 | Version check | embedded `schemaVersion`, equality | Accepted. Checked once per client, and a failed `meta.json` load isn't cached | grilling subagent |
| 19 | Public API tests | behavior, type, declaration report, packed smoke | All four, plus a `default`-condition test with mocked `fetch` | grilling subagent |
| 20 | `createDex` validation | sync checks; async `createDex` | Sync checks, unknown keys throw, no I/O at creation | grilling subagent |
| 21 | Entry points | main entry only; per-dataset subpaths | `pkdex` plus `./data/*` and `./package.json` | grilling subagent |

Glossary additions to `CONTEXT.md`: Client, Data source and Index summary.

## Audit

Single mode, Claude seat (Haiku), per the master's brief. The Gemini and GPT seats were not run.

- Round 1: APPROVE 8, with four minor problems, all fixed:
  - The 30 to 50 MB tree size had no source. It now cites the Distribution shape estimate.
  - The 2,100-entry largest index had no source. It now cites the same estimate.
  - Bun and Deno resolve the `node` export condition, so they read files and don't fetch. The Answer now says so.
  - The Node 20 end-of-life date had no citation. The Answer now cites the Node release schedule and the 22.12.0 release notes.
- Round 2: APPROVE 8. The seat confirmed all four fixes and raised two new minor problems. The main thread declined both:
  - "The tree size should say estimated." Declined: the sentence already reads "by the Distribution shape estimate".
  - "The 2,100 count depends on the item data scope." Declined: the no-pagination rule does not depend on the exact count. Even all 2,223 PokeAPI item rows would make an index that loads once.

The gate opened at round 2 of 5.

## Assumptions and hand-offs

- Release and versioning (decided in parallel) is assumed to make `schemaVersion` an integer that changes on any schema change. It also owns the semver bump for a declaration change, the choice between api-extractor and a `.d.ts` snapshot, and where the tests run in CI.
- Field inventory (decided in parallel) owns the final index field names and the event fields in learnset records. A new index field needs a stated filter use.
- Distribution shape still owns the packed-artifact smoke test. This ticket adds what it must cover: Node 22.12 and the current LTS, read through `node`.
