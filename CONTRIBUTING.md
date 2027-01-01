# Contributing

Thanks for helping. This page covers the workflow. [CONTEXT.md](./CONTEXT.md) holds the glossary and [docs/adr](./docs/adr) the decisions behind the design. [docs/schema](./docs/schema/README.md) describes the data, and [docs/maintaining.md](./docs/maintaining.md) covers releases.

## Setup

pkdex uses [bun](https://bun.sh). Node 22.12 or later is the supported runtime for the package.

```sh
bun install --frozen-lockfile
bun test tests
bun run typecheck
```

`bun run typecheck` runs `tsc` over the whole repo and needs a large heap. The script sets `NODE_OPTIONS=--max-old-space-size=12000` for you.

## The pipeline

`bun run build` turns the sources into the `data/` tree in four stages, always in this order:

1. **Fetch** writes every raw source response to the gitignored `.cache/sources/`. It is the only stage that uses the network.
2. **Transform** is a graph of pure steps over the cache. Steps pass data in memory and never read the output directory.
3. **Validate** checks the whole in-memory model. An `error` blocks the write. A `report` finding goes into the build report and blocks nothing.
4. **Write** stages the files and swaps them in only when validation found no `error`.

Useful flags: `--offline` fails on a missing cache entry, `--refresh [source]` fetches again, `--only <step>` runs one step and its dependencies and writes nothing, and `--allow-shrink` accepts a record count that dropped (local runs only). Build reports land in `.cache/reports/` and are never committed.

The test suites run on committed fixtures, so they need no network and no cache. `tests/fixtures/sources/` holds small source cuts for the transform tests. `tests/fixtures/pipeline/` holds a trimmed copy of every source, enough to run the whole step graph through the real gate. Run them with `bun test tests`. A full-cache build is not part of the tests.

Regenerate the pipeline fixtures from a filled cache with `bun run fixtures:trim [cacheDir]`. Run it after a source query changes, or when a golden record or an exception needs rows the trim drops. The trim keeps the committed `retrieved` dates, and cuts the Bulbapedia catch, place and trainer pages down to those `PAGE_CUTS` keeps.

## The five test suites

1. **Transform unit tests** (`tests/build`, `tests/transform`) against the fixtures. Each `error` check has a deliberately broken fixture row.
2. **The validator over the output** (`tests/gate`, `tests/pipeline`).
3. **Golden canonical records** (`tests/golden`), the same set the validation gate uses.
4. **The determinism test**: build the whole pipeline twice from `tests/fixtures/pipeline/` and compare the manifests and every output file byte for byte.
5. **The `toId` lint test** (`tests/ids`): no code outside `toId` derives an ID by string manipulation.

Client and docs tests sit beside them in `tests/client` and `tests/docs`.

## Never commit `data/`

The `data/` tree is build output. It is gitignored and ships in the release package. The committed files that describe it are `manifests/build-manifest.json` and `manifests/source-manifest.json`. A build rewrites both, so run `git checkout -- manifests` after a local build unless you mean to change them. `bun run build:fixtures` builds a partial `data/` from the test fixtures with no network and leaves `manifests/` alone. It refuses to replace an existing `data/` without `--force`.

## Exceptions and curated tables

Every allowlist uses one format: one JSON file per check holding `entries`, each with a `key`, a `reason` and the `added` date. A malformed entry or a missing reason is a build error. An entry that no longer matches anything shows up in the build report. In `history-conflicts.json`, `presence-unknown.json` and `evolution-source-errors.json` it fails the build, so delete the entry when the check it excused passes.

Add an entry when a check fails for a reason you can state and cite:

| Where | When |
|---|---|
| `exceptions/absent-fields.json` | A required field has no value upstream. |
| `exceptions/sprite-gaps.json` | A forme or item has no sprite upstream. |
| `exceptions/text-redactions.json` | A rights holder names a text that must not ship. |
| `crosswalk/crosswalk.json` | A PokeAPI row needs a manual match to a @pkmn entry. |
| Other files in `exceptions/` and `tables/` | The check that owns the file names it in its error. |

### Presence overrides

`exceptions/presence-unknown.json` sets what one entity reads in one version group. A key is `<forme|move|ability|item>:<id>:<vg>:<state>`, and a cell takes one entry. The state is one of three:

| State | The cell |
|---|---|
| `unknown` | No source settles it, so it is listed as unknown. |
| `present` | It is listed as present. |
| `absent` | It is left out of the roster's present, unobtainable and unknown lists. |

A `present` or `absent` reason must cite a positive statement about that cell, with one of these tokens: `PokeAPI <file or endpoint>`, `@pkmn <path>`, `pret/<repo> <sha>` or `PKHeX <sha>`. For a decompilation or PKHeX, add the file and lines. The build checks only that a token is there, so review checks the citation. A missing learnset, encounter or other row in a partial table is not evidence, and neither is a wiki page alone. Two kinds of absence do count:

- A pinned decompilation's complete table for that kind of entity (species constants, base stats, graphics) has no entry for it.
- The entity debuted in a group released after this one. PokeAPI's group ids are not release order, so the reason names the release order.

**Debut-group absence.** With no entry, a forme reads `absent` in a group that has no forme source of its own (and is not a DLC group) when PokeAPI's form introduction group is a later group of the same generation, ordered by `RELEASE_ORDER` in `scripts/history/groups.ts`. An entry outranks the rule, so an `absent` entry for such a cell is stale. A PokeAPI learnset row that names a forme the rule removes fails the build until a cited `present` entry covers the cell.

The build fails an `absent` forme or move entry when a PokeAPI learnset row in that group names it. An entry fails as stale when its cell would read the same without it, unless it is a `present` entry that excuses a forme with no PokeAPI learnset row.

A renamed ID needs an entry in `curated/renames.json` (`type`, `from`, `to`, `reason`, `added`) in the same change, or the release counts it as a removal. [docs/maintaining.md](./docs/maintaining.md#bad-releases) lists what the release gate checks.

## The changelog and `schemaVersion`

Describe every code or schema change under `## Unreleased` in `CHANGELOG.md`, in the same commit as the change. A data-only change needs no entry.

Use these headings when they apply:

- `### Breaking (API)` for a removed or changed client export. Name the old and new form.
- `### Breaking (schema)` for a change in a field's meaning that the field list cannot show. The release fails unless `schemaVersion` goes up with it.

`schemaVersion` goes up on every breaking change to paths, file shapes or field meanings, and it never resets. In 0.x a breaking change bumps the minor version. The release gate enforces the changelog rule. There is no pre-merge check.

## Adding a field

1. Add the field to the record type in `src/records.ts` with a TSDoc summary and exactly one `@source` tag: `pkmn`, `pokeapi` (optionally `pkmn > pokeapi`), `derived` (the summary states the rule), or `curated:<path>` naming a checked-in table. `@crosscheck <source>` marks a report-only cross-check.
2. Add the field to the schema, the transform and the golden records.
3. Run `bun run docs:schema` to regenerate `docs/schema/`. `bun run docs:schema --check` fails when a page is stale or a field is missing its summary or source.
4. Regenerate the schema fingerprint when the release tooling asks for it. A new optional field passes as additive.
5. Note the change under `## Unreleased`.

## Docs

`bun run docs:check` runs the doc gates: stale schema pages, region markers, `ts` code blocks, relative links and anchors. Generated regions in `README.md` and `docs/limitations.md` sit between `<!-- generated:begin name -->` and `<!-- generated:end name -->`. Do not edit between them. The release build fills them from real data, and `bun run docs:regions` does the same on your machine.

The release build also runs every README `ts` block against the packed tarball, and `bun run smoke-pack` does the same on your machine once `data/` is built. Put `<!-- no-run -->` on the line above a block that must not run. The packed README must stay at or under 60,000 bytes.

## Terms and decisions

Use the words in [CONTEXT.md](./CONTEXT.md). Change it only when a term changes. Record a decision that closes off an option as a new file in [docs/adr](./docs/adr).
