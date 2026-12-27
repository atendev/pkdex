---
type: grilling
blocked_by: [001-bulbapedia-dependency, 005-full-learnset-fetch, 006-id-scheme]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:57:19Z
assets: [../assets/012-pipeline-and-validation-report.md]
---

# Pipeline architecture and validation gate

## Question

How is the build structured and gated?
- A dependency-ordered phase graph instead of numbered phases. Today tags read evolutions before they're built, and phase 2 duplicates entries on rerun.
- Caching of raw source responses.
- Deterministic output.
- What blocks a write: schema validation, referential integrity, canonical-value fixtures and count checks.

Also, which tests replace the current count-based ones?

Evidence: [01-ingestion-core.md](../assets/review/01-ingestion-core.md), [05-tests-docs.md](../assets/review/05-tests-docs.md).

## Answer

Decided in auto mode over two grilling rounds. The main thread wrote the questions, and a Sonnet grilling subagent answered them. Facts come from [01-ingestion-core.md](../assets/review/01-ingestion-core.md), [05-tests-docs.md](../assets/review/05-tests-docs.md), `scripts/index.ts`, `scripts/utils/pokeapi.ts` and `tests/`.

**Stages.** The build runs four stages in a fixed order: fetch, transform, validate, write.
- **Fetch** writes every raw source response to the source cache. It is the only stage that touches the network.
- **Transform** is a graph of pure steps over the source cache. Each step declares its named inputs and outputs, and the runner orders steps by those declarations. A cycle is a build error. Steps pass data in memory, never read the output directory, and never change another step's output. That removes both today's bugs: tags declare evolutions as an input, so they can't run first, and no step appends to data it read from disk, so a rerun can't double flavor text.
- **Validate** runs on the whole in-memory model (see the gate below).
- **Write** happens only when validation reports no `error`.
- `--phase` goes away. Every build transforms everything from the cache, which is cheap once the cache is warm. Flags choose only what to fetch. `--only <step>` is a dev flag that runs one step and the steps it depends on, prints the result, and never writes.

**Source cache.** Raw responses live in a gitignored `.cache/sources/`, keyed by source, query and a hash of the variables.
- The default mode fetches only missing entries. `--refresh [source]` fetches again. `--offline` fails at the first missing entry. `--refresh` and `--offline` can't be combined. CI always runs with `--refresh`.
- A committed **source manifest** records the installed @pkmn package versions, the PokeAPI fetch date, and each query's row count and content hash. It holds the only dates in the build's committed files. A manifest diff is the signal that sources changed.
- @pkmn is not cached. The lockfile pins it. The build fails when the installed @pkmn version differs from the lockfile's.
- Committing the raw responses was rejected for size: the 665,810 PokeAPI learnset rows alone come to 81 MB minified in today's format ([Fetch the full PokeAPI learnset set](./005-full-learnset-fetch.md)), more than the whole 72 MB `data/` today.

**Fetching.** One GraphQL wrapper serves every query. It has a timeout, a fixed number of retries with backoff on 429, 5xx and network errors, and a generic User-Agent. Every query has `order_by` and is paged, and the fetched row count must equal the aggregate count from the same run. Exhausted retries fail the build. The fetch stage also pulls PokeAPI's `machine` table, paged like learnsets, for the learn record `machine` attribute.

**Deterministic output.** The same cache and the same code produce byte-identical output.
- Top-level records sort by canonical ID with a plain code-unit compare. `localeCompare` is banned.
- Every nested array has a documented order, either sorted by named keys or kept in a named source order such as PokeAPI `order`. The schema doc states each array's rule.
- Object keys come out in schema order, because the writer serializes the validator's parsed output.
- Data files hold nothing run-dependent: no timestamps, no commit hashes, no machine paths.
- A test builds twice from the source fixtures and compares hashes.
- Minified vs pretty output belongs to the Distribution shape ticket.

**Validation gate.** Every check collects its failures, and the build reports them all at once. There are two severities. An `error` blocks the whole write. A `report` finding goes into the build report and never blocks.

The `error` checks:
1. **Schema.** Every record passes its entity schema: closed enums, required fields, types, no placeholders.
2. **Referential integrity.** The pass the Canonical ID scheme ticket defined.
3. **Domain invariants.** The rules earlier tickets set, among them the evolution event-to-condition matrix, the current-method rule, `fixedGender`, learn record uniqueness and conflicts, and crosswalk completeness.
4. **Source completeness.** Each paged fetch returned exactly its aggregate count.
5. **Golden fixtures.** A committed set of canonical records must match the built values exactly (see Tests).
6. **Shrink.** An entity whose record count dropped since the previous build fails, unless the run passes `--allow-shrink` or the shrink acceptance file lists the entity with its delta and a reason. CI uses the acceptance file only. The flag is for local runs. Growth is reported, never blocked. Count thresholds written by hand are gone.

The checks handed to this ticket:
- **@pkmn learnset cross-check: `report`.** Allowlisted deltas stay silent. New deltas and stale allowlist entries go into the report. This keeps the Learnset model rule that PokeAPI lag never fails a build.
- **Mega learn-row check: `error`,** unless an exceptions entry lists the forme with a reason. Mega rows are dropped only after the check passes for that forme, so a mismatch never loses rows silently. It compares PokeAPI with itself, so the lag argument doesn't apply, and a silent drop is what the ID scheme forbids.
- **Machine join: `error`.** A `machine` learn row with no machine for its (move, version group) fails.

**Exceptions files.** Every allowlist and exceptions table, including the shrink acceptance file, uses one format: one committed file per check, each entry holding a key, a reason and the date it was added. A schema-checked loader reads them, so a malformed entry or a missing reason is an `error`. An entry that no longer matches anything is a `report` finding.

**Schemas.** Each entity has one runtime schema in TypeScript, and the TS types are inferred from it. No code imports data JSON for its types, which also avoids `tsc` running out of memory on the 55 MB file. The schema library is an implementation choice, but it must return parsed output in schema key order and export JSON Schema. Whether JSON Schema ships is the Distribution shape ticket's call. The validator isn't parameterized by generation. Later generation overlays get their own schemas. No check outside the golden fixtures may hard-code a Gen 9 value for a field that can vary by generation.

**Write.** The build writes every file to a staging directory beside the output root, on the same filesystem, and then swaps it in with renames. An error before the swap deletes staging and leaves the committed output as it was. A stale staging directory from a crash is deleted when the next build starts. The swap doesn't depend on the output layout, so the Distribution shape ticket is free to pick one.

**Build manifest.** A committed build manifest sits beside the output. It holds each entity's record count, a content hash per output file, and a pointer to the source manifest. The build reads it at start, before staging is created, and the shrink check compares against it. A missing manifest (fresh clone, first run) skips the shrink check and says so in the report.

**Build report.** Each run writes JSON plus a Markdown summary to a gitignored `.cache/reports/`, failed runs included. It holds every `report` finding, every `error` on a failed run, stale exception entries, count deltas, and the build-code commit with a dirty flag. CI uploads it as an artifact. It is never committed, so the commit hash causes no churn. To tell whether a data diff came from code or sources, compare source manifests: a changed manifest means sources changed, an unchanged one means code.

**Tests.** The `count >= N` tests and the table DSL with positional array matching are deleted. Five suites replace them:
1. Unit tests for each transform step against committed **source fixtures** in `tests/fixtures/sources/`. They hold real responses trimmed to a few records, refreshed by a script, and must include a branching chain, a mega, a regional form, a gender-fixed species and a TM learn. They also include one deliberately broken source row per `error` check, so each check has a test that proves the build fails on it. The `toId` cases the ID scheme pinned live here.
2. The validator over committed output. It also compares each file's hash with the build manifest, so a hand edit or stale data fails without a network build.
3. Golden canonical records, the same set the gate uses, run against committed output. The set covers each entity, Gen 1 species (the class of regression the old `>= 100` test hid for months), and at least one record per domain-invariant edge: a mega, a regional form, a gender-fixed species, a branching evolution and a TM learn.
4. The determinism test.
5. A lint test that no code outside `toId` derives an ID by string manipulation.

The full-cache build is not part of `bun test`. CI must run `bun test`, but the Release and versioning ticket owns the workflow.

**Assumptions on other tickets.**
- Distribution shape: built output stays committed. If it moves out of git, the build manifest stays committed, suite 2 runs on a fresh build from the source fixtures or the CI source cache, and the shrink check compares against the last released build manifest. Output layout, minification and JSON Schema shipping are that ticket's. Settled at merge: Distribution shape takes the data tree out of git, so the out-of-git branch above applies.
- Sprite model: if any network existence check for sprite files survives, it runs in the fetch stage and its results are cached and recorded in the manifest like any source response. A network error fails the fetch and never records a sprite as missing.

**Handed on.** Tests in CI, rebuild triggers and the publish workflow go to the Release and versioning ticket. Public API tests go to the Client API contract ticket, and the packed-artifact smoke test goes to the Distribution shape ticket. The tags step's inputs go to the Tag sources ticket.

**Excluded:** numbered or reordered phases, steps that read earlier output from disk, partial `--phase` runs, committed raw responses, alphabetical key order, `localeCompare`, timestamps in data files, hand-written count thresholds, a third severity, a hard fail on the @pkmn cross-check, a generation-parameterized validator, the build-code commit in a committed manifest, and the `count >= N` test DSL.

Timing: wall 5m, active 5m, user 0s, wait 0s, blocked 0s | grill 2m, implement 53s, audit 1m (2 rounds), gate 30s | tools 45 (7 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 118k | cost $2.02 opus-5-5 + $0.01 haiku-5-5 + $0.13 sonnet-5-5
