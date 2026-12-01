---
type: grilling
blocked_by: [013-distribution-shape, 014-client-api-contract, 015-release-and-versioning]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:39:15Z
assets: []
---

# Public docs set

## Question

What docs ship with the first public release, and where does each live? Candidates: a README rewrite (the current one documents `Dex.load()`, which doesn't exist), schema docs per entity type, per-field provenance (which source fills each field, from Field inventory), known limitations (encounter coverage gaps, sprite gaps, Nintendo/TPC content shipped by tolerance), CDN pinning guidance (from Release and versioning), and CONTRIBUTING.

Decide which of these are generated from the build (schema fingerprint, field inventory, coverage statuses) and which are hand-written, which ship in the npm package versus stay in the repo, and what the release gate checks about them.

## Answer

Decided in auto mode over two grilling rounds. The main thread wrote the questions, and a Sonnet grilling subagent answered them for the owner. The log is in [019-public-docs-set-grilling.md](../assets/019-public-docs-set-grilling.md), npm packaging facts are in [019-npm-docs-packaging.md](../assets/019-npm-docs-packaging.md), and the full reasoning is in the [decision report](../assets/019-public-docs-set-report.md). New terms are in [CONTEXT.md](../../../../CONTEXT.md) under Docs.

**The set.** The first public release (0.2.0) ships with these docs:

| Doc | Written by | Ships in npm | Contents |
|---|---|---|---|
| `README.md` | hand, one generated table | yes (npm always packs it) | pitch, Docs link table, Install, Quick start, Data sources, API tour, Versions and pinning, Coverage summary, License and legal |
| `CHANGELOG.md` | hand `Unreleased`, generated `### Data` (015) | yes, added to `files` | Keep a Changelog, per release |
| `docs/schema/README.md` | hand | no | data tree layout and file shapes, rules that types can't state, `@source` vocabulary |
| `docs/schema/<type>.md` | generated from the record types | no | one field table per entity type |
| `docs/limitations.md` | hand, with generated regions | no | known gaps and what pkdex does not cover |
| `docs/maintaining.md` | hand | no | release operations |
| `CONTRIBUTING.md` | hand | no | contributor workflow |
| `NOTICE`, `LICENSE-DATA`, `LICENSE` | hand (016) | yes | unchanged from Copyrighted content |
| `CONTEXT.md`, `docs/adr/` | hand | no | glossary and decisions for contributors |

There is no `docs/api.md`, `docs/cdn.md`, `docs/provenance.md`, TypeDoc output, SECURITY.md or `data/README.md`.

**README.** It replaces today's 504-line README, which documents a static `Dex.load()` that 014 removed. (The Notes allow a stopgap fix of that line before the rewrite.) In order:
1. Title and one-line pitch, then a Docs table linking every doc above, including License and legal.
2. Install, with one line saying the data terms differ from the code's and linking to License and legal.
3. Quick start with `createDex`.
4. Data sources: the installed package through the `node` condition, version-pinned jsDelivr URLs, the release zip with `manifest.json` checksums, and a custom base URL or reader.
5. API tour: `get`, `list` and filters per entity type, learnsets with machines and borrowed copies, encounters with coverage, sprite URLs, errors, `structuredClone` for a mutable copy. TSDoc in the shipped `.d.ts` is the full reference. A separate API page or TypeDoc output would duplicate it and the declaration report, and there is no Pages site to host HTML.
6. Versions and pinning: `schemaVersion` vs `dataVersion`, 0.x minors are breaking, caret ranges never cross a 0.x minor, CDN users pin an exact version (`pkdex@0.4.2`) because range and `@latest` URLs can change shape, and `renames.json` once it exists (015). This is the CDN pinning guidance. It gets no page of its own.
7. Coverage summary: the per-game encounter coverage table, generated (011), linking to `docs/limitations.md`.
8. License and legal: the section 016 fixed, with its five points.
9. A one-line pointer to the 0.2.0 CHANGELOG entry for 0.1.x users.

The README stays at or under 60,000 bytes measured on the packed copy. The registry `readme` for webpack measured exactly 65,536 characters against an 80 KB file, so npm probably truncates at 64 KiB, though npm doesn't document it.

**Schema docs come from the record types.** The TypeScript record types are the one source for both the schema fingerprint (015) and the field reference. Each public field carries a TSDoc summary and one `@source` tag:
- `@source pkmn` or `@source pokeapi`, with an optional fallback: `@source pkmn > pokeapi` (as `introducedIn` takes PokeAPI only when @pkmn lacks the entity).
- `@source derived`, where the summary must state the rule (`kind`, the battle-only flag from `revertsTo`).
- `@source curated:<path>`, naming the checked-in table (starter roots, forme-change table, paradox additions, crosswalk).
- An optional `@crosscheck <source>` for report-only cross-checks (weight against PokeAPI, egg groups against @pkmn).

A generator writes `docs/schema/<type>.md` from these: one table per entity type with Field, JSON type, Required, Source, Cross-check and Summary columns. Each page names its upstream package or endpoint once at the top. Upstream prose fields (`effect`, `shortEffect`, item prose) say in their summary that a text redaction may remove them (016). `tsconfig.build.json` does not set `removeComments` (`grep -n removeComments tsconfig*.json` finds nothing, as the grilling log records), so the same TSDoc, tags included, shows on IDE hover from `dist/*.d.ts`. That is why `docs/schema/` doesn't ship in npm. If a TSDoc lint is added, its `tsdoc.json` declares both tags.

**Provenance is the Source column.** Per-field provenance lives in the generated schema pages, not in its own page and not in the data. 016 already excluded a per-record provenance flag. NOTICE stays hand-written and credits sources by type, and its parenthesized field lists are not generated.

**The hand-written schema README** covers what types can't say: the tree layout and path patterns, the learnset tuple encoding with its `null` slot, `borrowedFrom` copies, the `machines.json` join, the precomputed index shapes, `meta.json` and `manifest.json`, the ID pattern and reserved stems, absent optional fields being omitted and never null, absent required fields existing only through an exceptions entry, event references holding only within one `dataVersion`, and the `@source` vocabulary.

**Known limitations page.** `docs/limitations.md` has two parts.
- Hand-written: data is a Gen 9 snapshot with no per-gen values; display names are English only; Nintendo/TPC names, the genus and sprite URLs ship by tolerance, and sprites are not included; Pokédex entries don't ship and are available from PokeAPI through `sourceIds.pokeapi`; PokeAPI GraphQL can trail REST, so a release may skip a week; event references don't persist across versions; runtimes other than Node 22.12+ are best effort; `main` between releases shows the last release's figures.
- Generated, each between a marker pair: the encounter coverage table per game with each `partial` gap's cited PokeAPI issue (the README summary comes from the same generator and record), with `none` explained as "zero rows in PokeAPI"; sprite gaps from the sprite-gap list, including item sprite gaps; absent values from the exceptions files, grouped by entity type, field and reason, with a count and at most five example IDs; and text redactions from the redaction list. Output is sorted and deterministic, so release diffs stay readable.

**When generated docs are written.**
- Code-derived docs (the schema reference) are regenerated and compared in `ci.yml` on every push, beside the fingerprint freshness check. A stale page fails.
- Data-derived regions (coverage, gaps, exceptions, redactions, counts) need real data, and `ci.yml` has only fixtures. The `release.yml` build job regenerates them and commits them in the release commit, with the CHANGELOG and manifests. `ci.yml` checks only that the markers are present and well formed.

**Links.** The repo README uses relative links, which work on GitHub at any ref, tags included. Only secondary sources describe it, but npmjs.com reportedly resolves relative links against the main branch, so an old version's npm page would show newer docs. The build job therefore rewrites relative links and images to `https://github.com/atendev/pkdex/blob/v<version>/<path>` in the copy it packs. The release commit keeps the relative source. `#anchor`-only links stay as they are. The GitHub Release body links the docs at the tag.

**Upgrade note.** The 0.2.0 CHANGELOG entry carries `### Breaking (API)` and `### Breaking (schema)` lists. Each bullet names the old and new form, for example ``Dex.load()`` becomes ``await createDex()``, the flat record becomes species, formes and appearances, `flavorText` is removed, and IDs and paths change. Under 015 either heading forces a minor, and 0.2.0 is a manual `bump=minor` run in any case. Only the schema heading also needs a `schemaVersion` bump. There is no separate migration guide.

**CONTRIBUTING.md** covers bun setup; the four pipeline stages and running them on fixtures; the five test suites; never committing `data/`; the shared exceptions format and when to add an exceptions, sprite-gap, redaction, crosswalk or renames entry; the `Unreleased` rule, the two Breaking headings and when `schemaVersion` must go up; adding a field (TSDoc summary plus `@source`, then regenerate the schema docs and fingerprint); and CONTEXT.md and ADRs. The changelog rule is documented here and enforced only by the release gate (015). There is no new pre-merge changelog check.

**docs/maintaining.md** covers the npm trusted-publishing bootstrap and the 2-day expiry, manual `release.yml` inputs (`bump`, `force`, `baseline`), turning the weekly schedule back on after GitHub disables it, the GraphQL-lag skip and the issues it opens, bad releases (fix forward, `npm deprecate`, `npm dist-tag`, never `npm unpublish`), handling rights requests, and moving off jsDelivr if needed.

**What the gates check.**
In `ci.yml` on every push and pull request:
1. The schema reference matches what the generator derives from the record types.
2. Every public record field has a TSDoc summary and one valid `@source`. An unknown source value or a `curated:` path that doesn't exist fails.
3. The generated-region markers in `README.md` and `docs/limitations.md` are present and well formed.
4. Every `ts` code block in `README.md` and `docs/**/*.md` typechecks with `tsc --noEmit`, with `pkdex` resolved to the built declarations rather than source.
5. Every relative link and `#anchor` in repo Markdown resolves to a file or heading, using GitHub's heading-slug rules. External URLs are not checked.

In the `release.yml` build job:
6. Data-derived regions are regenerated before the release commit, and a second run of the generator changes nothing.
7. The packed README has no relative links left and is at or under 60,000 bytes.
8. The packed-artifact smoke test runs every README `ts` block not marked `<!-- no-run -->` against the tarball with real data and fails if one throws. Output is not asserted.
9. The same test asserts that the tarball's top-level entries are exactly `package.json`, `README.md`, `LICENSE`, `NOTICE`, `LICENSE-DATA`, `CHANGELOG.md`, `dist/` and `data/`, and that `data/` holds `meta.json`, `manifest.json` and every type's `index.json`.

These sit beside gates other tickets own: NOTICE and LICENSE-DATA copies equal to the root files (016), Breaking headings and `schemaVersion` (015), and the declaration report (014). Hand-written prose has no check beyond links and snippets.

**`files`** becomes `["dist/", "data/", "NOTICE", "LICENSE-DATA", "CHANGELOG.md"]`. README and LICENSE are packed by npm on its own.

**Assumptions about tickets decided in parallel.**
- Pokédex coverage: if it defines a coverage status or gap list for pokedexes, that becomes another generated region in `docs/limitations.md`, and its fields take `@source` tags like any other. Nothing else here changes.
- Item tags: whatever tags it adds are fields with `@source` tags (`curated:<path>` for a table), and they appear in `docs/schema/item.md` and the README's item filters only if they are index fields.

**Excluded:** one big README; separate API, CDN or provenance pages; TypeDoc output; a hand-written or separately registered field reference; a per-record provenance field; shipping `docs/` in npm; a `data/README.md` in the tree or zip; generating data-derived docs on every push; main-branch or hand-maintained tag URLs in the README; running snippets against fixtures through an injected reader; a pre-merge changelog check; external link checking; a standalone 0.1 migration guide; SECURITY.md; generated NOTICE field lists.

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | grill 40s, research 3m, implement 1m, audit 1m (2 rounds) | tools 72 (29 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 135k | cost $2.58 opus-5-5 + $0.43 sonnet-5-5 + $0.01 haiku-5-5
