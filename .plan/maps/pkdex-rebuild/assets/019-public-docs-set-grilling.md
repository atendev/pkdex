# 019: Public docs set grilling log

Auto mode. The main thread wrote the questions, options and recommendations. A Sonnet grilling subagent answered for the owner. Packaging facts: [019-npm-docs-packaging.md](019-npm-docs-packaging.md).

## Facts checked by the main thread

- `README.md` is 504 lines and documents a static `Dex.load(): Dex` with sync per-type methods. The Client API contract (014) replaced it with an async `createDex`, and the static `Dex` class is excluded.
- The repo has `CONTEXT.md` (glossary, 312 lines) and `docs/adr/0001-species-and-forme-split.md`. There is no `CONTRIBUTING.md`, no `CHANGELOG.md` and no other `docs/` file.
- `package.json` `files` is `["dist/", "data/"]`. Copyrighted content (016) adds `NOTICE` and `LICENSE-DATA`.
- Already decided elsewhere and not reopened here:
  - 011: the README encounter coverage table is generated from the coverage record.
  - 013 and 015: the docs tell CDN users to pin an exact version. Paths and file shapes are the 0.x public contract. Event references hold only within one `dataVersion`.
  - 015: `CHANGELOG.md` is Keep a Changelog with a hand-written `Unreleased` section and a generated `### Data` part. Maintainer docs explain how to turn the weekly schedule back on. The schema fingerprint is derived from the TypeScript record types unless Field inventory produces a machine-readable list (it did not: 017 ships Markdown tables).
  - 016: the README "License and legal" section and its five points. Schema docs mark `effect`/`shortEffect` as upstream prose a text redaction may remove.
  - 012: build reports go to gitignored `.cache/reports/`. Exceptions files share one checked-in format. The sprite-gap list is checked in (010).
  - 014: TSDoc ships in the `.d.ts`; a committed declaration report surfaces public type changes.
- Decided in parallel, so assumed here: Pokédex coverage (020) and Item tags (022).
- `grep -n removeComments tsconfig*.json` finds nothing, so `tsc` keeps comments (its default) and TSDoc, custom tags included, survives into `dist/*.d.ts`.

## Round 1

| # | Question | Options | Recommendation | Subagent |
|---|---|---|---|---|
| Q1 | Doc inventory and locations | (a) one big README, (b) short README plus `docs/schema/`, `docs/limitations.md`, `docs/maintaining.md`, root `CONTRIBUTING.md` and `CHANGELOG.md`, (c) (b) plus `docs/api.md` and `docs/cdn.md` | (b), CDN pinning as a README section | accept. Add a short Docs link table at the top of the README. No SECURITY.md, because License and legal covers rights requests |
| Q2 | Schema docs source of truth | (a) hand-written per type, (b) separate field registry, (c) TS record types with a TSDoc summary and `@source` tag per field, feeding fingerprint and docs | (c), plus hand-written `docs/schema/README.md` for layout and encodings | accept. A field missing its summary or `@source` fails. Confirm the tag survives into the shipped `.d.ts`. Define the tag vocabulary in the schema README |
| Q3 | Per-field provenance | (a) `docs/provenance.md`, (b) Source column in generated schema pages, (c) per-record provenance field | (b) | accept. State cross-checks in the summary text and name the upstream package or endpoint once per page |
| Q4 | Known limitations split | hand-written prose plus generated regions (coverage, sprite gaps, exceptions, redactions), vs all generated or all hand-written | split, README carries only the coverage summary | accept. Regions sorted and deterministic, example IDs capped (5) with counts, one generator for README and page, say `none` means zero rows |
| Q5 | When generated docs are written | (a) release only, (b) every push, (c) code-derived checked in ci.yml, data-derived only at release | (c) | accept. ci.yml checks the markers are well-formed. Docs say `main` shows the last release's figures |
| Q6 | npm package contents | (a) add CHANGELOG and `docs/`, (b) CHANGELOG only, (c) nothing more; and whether `data/README.md` ships | (b), no `data/README.md` | accept. README links must be absolute. Check the `npm pack` file list against an expected set |
| Q7 | Contributor and maintainer docs | CONTRIBUTING plus `docs/maintaining.md`, or one file | split | accept. Suggested a CI check that `Unreleased` has content and fingerprint changes carry a Breaking entry |
| Q8 | README API depth | (a) README tour plus TSDoc, (b) plus TypeDoc output, (c) README links only | (a) | accept. README snippets must typecheck and run, so `Dex.load()` can't recur |

Research result ([019-npm-docs-packaging.md](019-npm-docs-packaging.md)): npm always packs package.json, README, LICENSE and COPYING; CHANGELOG and NOTICE need `files`. npmjs.com renders only the root README. The registry `readme` for webpack measured exactly 65,536 chars against an 80 KB file, so a 64 KiB truncation is likely but undocumented. Secondary sources say npmjs.com rewrites relative links against `repository` on the main branch. jsDelivr serves `.md` raw as `text/markdown`.

## Round 2

| # | Question | Options | Recommendation | Subagent |
|---|---|---|---|---|
| Q1 | README links on npmjs.com | (a) relative in the repo, rewritten to tag-pinned absolute URLs in the packed copy, (b) hard-coded main-branch URLs, (c) hard-coded tag URLs rewritten each release | (a); packed README fails on a relative link; README capped at 60,000 bytes | accept. Rewrite images too, leave `#anchor`-only links. Measure the cap on the packed copy |
| Q2 | Testing doc snippets | (a) ci.yml typechecks every `ts` block in README and docs, release runs README blocks against the packed tarball, (b) typecheck only, (c) run against fixtures with an injected reader | (a), `<!-- no-run -->` for blocks that only typecheck | accept. Resolve `pkdex` to the built types, not source |
| Q3 | Round-1 changelog check | (a) add it, (b) don't, the release gate already covers it | (b) | accept, suggestion withdrawn. CONTRIBUTING documents the rule |
| Q4 | Packed file list | exactly package.json, README.md, LICENSE, NOTICE, LICENSE-DATA, CHANGELOG.md, dist/, data/; or add docs/schema/ | the exact set, no docs/ | accept. Also fail if `data/` lacks `meta.json`, `manifest.json` or the `index.json` files |
| Q5 | `@source` vocabulary | (a) `@source <primary>[ > <fallback>]` with `pkmn`, `pokeapi`, `derived`, `curated:<path>`, plus `@crosscheck`, (b) free text, (c) cross-check in prose | (a) | accept. A `derived` field needs its rule in the summary. Declare both tags in `tsdoc.json` if a TSDoc lint is added |
| Q6 | Link checking | (a) offline relative links and anchors in repo Markdown, (b) plus scheduled external checks, (c) none | (a) | accept. Use GitHub's heading-slug rules. The packed README gets only the no-relative-link rule |
| Q7 | Upgrade note for 0.1.x | (a) migration guide, (b) 0.2.0 CHANGELOG Breaking headings plus a README line, (c) nothing | (b) | accept. Each breaking bullet names old and new form (`Dex.load()` becomes `await createDex()`) |
| Q8 | README outline | pitch, Docs table, Install, Quick start, Data sources, API tour, Versions and pinning, Coverage summary, License and legal; or legal near the top | legal last, one-line note under Install | accept. The Install note and the Docs table both link to License and legal. Markers wrap only the coverage table |

The frontier is empty after round 2.
