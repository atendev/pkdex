---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add Bulbapedia as a community-compiled source

## Question

The user approved reading Bulbapedia through its API for the data gaps nothing else fills. Add it as a source: an ADR 0005 update (what is read, numbers and rules only, no prose, the CC BY-NC-SA 2.5 license and why facts-only reading is the same approach the GPL sources use, the 5 second crawl delay), an entry in the source manifest and `SOURCE_TRUST` (tier `community-compiled`, updates `manual`, a one-line basis), a fetch helper that sends one request per 5 seconds with a generic client name and caches each page, the fixture build, and a note in `NOTICE`. Add no fills: the tickets that read a page do that.

Source rules (user decision, 2026-12-14): Bulbapedia may be read through its MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=content&rvslots=main`), never through scraped HTML. Its robots.txt sets `Crawl-delay: 5`, so send one request every 5 seconds, from one process, with a generic client name (no personal details). Read numbers and rules only, never copy prose into shipped data, and cache the extract the way the `serebii` source does. Its license is CC BY-NC-SA 2.5, so the tier is `community-compiled`, the value of any field it fills is cross-checked against a higher tier wherever one exists, and a value with no higher-tier check says so in the report.

Pages already known to exist (checked 2026-12-14): List of moves in Pokémon Legends: Arceus, List of moves in Pokémon Legends: Z-A, Shadow move, List of Shadow Pokémon, Status condition, Effort level, Grit, Plus Move, List of Pokémon in Pokémon Champions, Sinnoh Route 201 and the other Brilliant Diamond and Shining Pearl route pages, Grand Underground, and the catch rate, friendship, experience type and gender ratio lists.

## Handoff

Branch `t3/add-bulbapedia-community-source`. Context limit hit at 153k, audit round 0 (council not yet run). Tag `wfm-all-generations-119-1797223251`.

**Done (all in the wip commit):**
- `scripts/history/bulbapediaSource.ts`: empty `BULBAPEDIA_PAGES`, API URL, `parseRevision`, `robotsRules`, `proseProblems`, `createThrottle` (5 s, one chain), `createRequester` (robots check, generic client `pkdex-data-build`), per-page cached `fetchBulbapediaSource` (extract + revision only).
- Wired: `sources.ts` (SOURCE_GROUPS, FetchedSources, FetchDeps), `steps.ts` seed `rawBulbapedia`, `build.ts`, `fixtureSources.ts`, `trim-fixtures.ts`, `manifest.ts` (`bulbapedia` entry), `sourceTrust.ts` (community-compiled, manual).
- `tests/history/bulbapedia.test.ts` (21 pass), empty fixture `tests/fixtures/pipeline/bulbapedia.json.gz`, typecheck clean.
- Docs: ADR 0005 update + licence row, ADR 0006 table, `docs/maintaining.md` section, `NOTICE`.
- Live check 2026-12-14: robots.txt `Crawl-delay: 5` in `*` group; one `Shadow move` API read, 5 s spacing worked. Nothing kept.

**Left, in order:**
1. `manifests/source-manifest.json` needs a `bulbapedia` entry (after `serebii`, before `champions`: site, api, retrieved null, license CC-BY-NC-SA-2.5, terms, pages {}) and `trust.bulbapedia`. A full offline build is impossible here (the main checkout cache `/home/aten/projects/pkdex/.cache/sources` lacks the current serebii extract; no network allowed beyond Bulbapedia). Hand-edit it, matching `buildSourceManifest` output order. Then update `manifests/build-manifest.json`: `sourceManifest.sha256`, `files["NOTICE"]`, and `files["meta.json"]` (meta = `{schemaVersion, dataVersion, generatedAt, sources, trust, counts}` per `layout.ts:191`; verify a reconstruction of the OLD meta hash `d5c59c13…` first, otherwise leave those two hashes and tell the master a CI build must refresh them). Also `LICENSE-DATA` unchanged.
2. Run `bun test tests` and `bun run typecheck`, `bun run docs:check`.
3. Council audit (read `~/.claude/skills/council-audit/SKILL.md`) against the ticket's Question and Notes, up to five rounds.
4. Write `.plan/maps/all-generations/assets/119-bulbapedia-source-report.md` (no unslop), `## Answer` in the ticket, delete this Handoff section, run the timing close, commit, push branch without force, open PR against `wayfinder/all-generations-master` if the repo uses PRs. Do not edit map.md. Decisions line to return: Bulbapedia is a `community-compiled`, `manual` source read through the API only, 5 s apart, extract and revision cached, no fills, `BULBAPEDIA_PAGES` empty.

**Open problems from council:** none yet. **Read first:** `scripts/history/bulbapediaSource.ts`, `scripts/pipeline/manifest.ts`, ADR 0005's 2026-12-14 update.
