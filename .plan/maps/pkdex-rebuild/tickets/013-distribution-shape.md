---
type: grilling
blocked_by: [003-data-licensing, 005-full-learnset-fetch, 006-id-scheme]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T13:57:19Z
assets: []
---

# Distribution shape

## Question

How do consumers get the data? Options:
- per-entity static JSON under a versioned path (`/v1/pokemon/{id}.json`) on GitHub Pages or jsDelivr
- an npm package
- both

Then: what file layout, precomputed indexes (e.g. move to learners) and compact encoding (learnsets are 55.9 MB, about 4.6 MB compact)? What do npm and the CDN each carry?

Evidence: [04-packaging-api.md](../assets/review/04-packaging-api.md) ("Recommended distribution shape"), [03-data-accuracy.md](../assets/review/03-data-accuracy.md).

## Answer

Decided in auto mode. The main thread wrote two grilling rounds and a Sonnet grilling subagent answered them. Learnset sizes were measured on the full 665,810-row PokeAPI fetch ([measurements](../assets/013-distribution-scripts/sizes.json)), and host limits were checked against primary docs ([hosting limits](../assets/013-hosting-limits.md)). New terms are in [CONTEXT.md](../../../../CONTEXT.md). Full reasoning: [decision report](../assets/013-distribution-shape-report.md).

**Channels.** One build writes one data tree, `data/`. The `pkdex` npm package carries it. jsDelivr serves the same files straight from the npm tarball at version-pinned URLs (`cdn.jsdelivr.net/npm/pkdex@0.4.2/data/species/pikachu.json`). These are immutable, cached for a year and sent with CORS `*`, and there is nothing extra to deploy. A GitHub Release asset zips the same tree. The docs tell CDN users to pin an exact version, because jsDelivr caches `@latest` and range URLs for up to 7 days. GitHub Pages is excluded: it adds a deploy, serves only the last tree, and offers nothing jsDelivr lacks. The release ticket may add it later.

Two host facts back this choice. jsDelivr serves deep files from a many-file npm package: `@mdi/svg@7.4.47` has 7,453 files, and a deep file came back 200 with CORS `*` ([hosting limits](../assets/013-hosting-limits.md#checked-by-the-main-thread-2026-12-01)). Neither jsDelivr nor npm documents a file-count limit. Two policy risks remain:
- npm's terms bar using the registry "as a general purpose database". pkdex publishes one versioned package that installs the normal way, and nothing queries the registry per entity at runtime, so this is ordinary package use. CDN traffic hits jsDelivr, not the registry.
- jsDelivr's terms page couldn't be read, so its stance on data-API traffic is unverified. Its README sets no bandwidth limit. If jsDelivr objects, the release zip and a GitHub Pages deploy of the same tree are the fallback, and the release ticket owns that switch.

**One package.** Client code (`dist/`) and data (`data/`) ship in the one `pkdex` package for 0.x. All data sits under `data/`, so a later split into a client package and a data package is a move, not a reshape. If install size draws complaints, the split becomes a release-ticket question. A split now would force a client-data compatibility rule that nobody has set.

**No version in the path.** The package version pins the schema. One package version holds one schema, so `data/v1/` would be redundant, and two schema trees side by side would double the size. `data/meta.json` states `schemaVersion` and `dataVersion`.

**Layout.** Keyed entity types get one file per entity plus an `index.json` that lists every ID with summary and filter fields. Small closed sets (types, natures, games, version groups, generations, learn methods) are single files. Whole-dataset bundles are not shipped. The client API ticket names the fields each index carries. Until then an index carries the ID, the name and the species-forme links.

```
data/
  meta.json  manifest.json  NOTICE  LICENSE-DATA
  types.json  natures.json  games.json  version-groups.json  generations.json  learn-methods.json
  machines.json                        {versionGroup: {moveId: machineItemId}}
  species/index.json  species/{speciesId}.json     species + formes (with events) + appearances
  learnsets/{formeId}.json
  moves/  items/  abilities/  pokedexes/           index.json + {id}.json
  evolution-chains/index.json  evolution-chains/{rootSpeciesId}.json
  locations/index.json  locations/{locationId}.json        location + its area IDs
  location-areas/{areaId}.json                     area + its encounters
  sprites/{speciesId}.json
  indexes/forme-species.json           formeId -> speciesId
  indexes/species-chain.json           speciesId -> root species (chain file)
  indexes/move-learners/{moveId}.json
  indexes/forme-encounters/{formeId}.json
```

**Species, formes and appearances.** `species/{speciesId}.json` embeds the species, all its formes, each forme's appearances and each forme's `events` list. `species/index.json` lists each species with its forme IDs, and `indexes/forme-species.json` resolves a forme ID to its species file in one lookup. Separate forme and appearance trees are excluded because a forme read would take three fetches. One file per forme is excluded because it copies species data into every forme. A forme's learnset and encounters live in their own files, keyed by forme ID.

**Learnset encoding.** `learnsets/{formeId}.json` is `{"versionGroups": {vg: {method: [entry]}}, "borrowedFrom": {vg: [formeIds]}}`. An entry is a bare move ID when level, order and enhancement level are all absent. Otherwise it is the tuple `[moveId, level|null, order|null, enhancementLevel?]`. The learnset model stores `level` on level-up records only (PokeAPI writes 0 elsewhere), so the encoding writes `null` in that slot when a non-level-up entry needs a later position. That happens only on the 194 `reminder` rows that carry an enhancement level ([005 census](../assets/005-full-learnset-fetch.md)). That is the one tuple shape, and the schema documents it once. Measured on the full fetch, this is 9.36 MB minified (643 KB gzip, per-forme median 5.7 KB, max 34.6 KB). Plain records come to 49.9 MB (3.19 MB gzip). The measurements key files by PokeAPI pokemon name instead of canonical forme ID, which shifts sizes by a few percent, and they leave out borrowed copies. The ticket's "about 4.6 MB compact" was the review's estimate for the old 405k-record file. The real target is the 665,810-row, 27-group set, and this encoding of it is 9.36 MB minified and 643 KB gzipped. An integer-indexed single file would save another 3.4 MB, but it can't be read without its dictionaries, so it is excluded. The client API rebuilds the logical learn record from the file.

**Machines.** Learn records in the tree carry no `machine`. `machines.json` holds it once per (version group, move), and the client joins it back. The build fails if one (version group, move) pair maps to two machines. That check matches the learnset model's rule that a record conflicting only on `machine` fails.

**Borrowed learnsets ship as marked copies.** The forme record keeps the model's `learnsetFrom` pointer. The learnset file also carries the borrowed groups as copies under `versionGroups`, with `borrowedFrom` naming the sources for each copied group. `borrowedFrom` is omitted when empty. Static consumers answer "what does Silvally-Fire learn" in one fetch. The build checks that each copy equals the union of its sources. Per version group a forme owns or borrows, never both, and the build fails if a forme has both. The build report records the bytes the copies add.

**Events.** The learnset model asked this ticket to confirm that event list order is stable across snapshots. It can't be confirmed: @pkmn's `eventData` is a plain array with no event IDs and no documented ordering guarantee, so a later @pkmn release may insert or remove entries. The rule instead: event references (forme ID plus list index) are valid only within one `dataVersion`. The schema docs say not to persist these references across versions. If consumers turn out to need persistent event IDs, content-derived IDs go to the release ticket as a deferred item. The build checks that every indexed (forme, event index) exists and delivers the indexed move.

**Precomputed indexes.**
- `indexes/move-learners/{moveId}.json` is `{"versionGroups": {vg: {method: [formeId]}}, "events": [[formeId, eventIndex]]}`. Borrowing formes are listed under their own ID, which the marked copies make automatic. Measured for the version-group part only, without the small `events` list: 834 files, 7.8 MB in total, median 3.2 KB, max 141 KB. The forme-keyed shape `{formeId: {vg: [methods]}}` is excluded at 19.4 MB with a 364 KB max.
- `indexes/forme-species.json` and `indexes/species-chain.json`. The second maps each species to its root species, which names the chain file.
- Type, ability and egg-group lists are left out. The client API ticket can derive them from the `index.json` files.

**Encounters.** Each encounter is stored once in `location-areas/{areaId}.json`. `indexes/forme-encounters/{formeId}.json` is a generated copy of that forme's full encounter rows, so "where do I find X" is one fetch. A species-level query reads its formes' files. `locations/{locationId}.json` holds the location and its area IDs. The location and area files are the only sources of truth, and the forme index is never edited by hand.

**Encoding.** Minified UTF-8 JSON with full field names and a fixed key order. There are no tuples outside learnsets and indexes. Absent optional fields are omitted, never written as null, except inside a learnset tuple where position needs `null`. The shipped tree has no pretty-printed or gzipped copies, because npm and the CDN compress already.

**Root files.**
- `meta.json` holds `schemaVersion`, `dataVersion`, `generatedAt`, source versions (the @pkmn package versions and the PokeAPI snapshot date) and per-type counts. Version information lives only there, and entity files carry no envelope.
- `manifest.json` lists every file except itself, with its path, byte size and sha256. Mirrors, diff tools and consumers use it to check that the npm, CDN and zip copies match. The build checks that the manifest and the `index.json` files agree, so they are enough to enumerate the tree.
- `NOTICE` and `LICENSE-DATA` sit inside `data/` so the zip and CDN copies carry them. The package root keeps its own NOTICE.

**What each channel carries.** npm carries `dist/` (client and types) plus `data/`. jsDelivr serves the npm tarball as is. The release zip is exactly `data/`, with no client code, byte-identical to the npm copy.

**Built data leaves git.** `data/` becomes build output: gitignored, produced in CI, and published to npm and the release zip. Rewriting 9 to 50 MB of files on every rebuild bloats history, and git is not a channel.

**Budget, enforced by the build.**
- The build fails if any file is over 1 MB (jsDelivr's only stated per-file limit is 20 MB, for GitHub files; it states none for npm) or the unpacked tree is over 100 MB (jsDelivr's package limit is 150 MB). It names the offending path.
- The build report records file count, unpacked size and tarball size for each release. It warns above 20,000 files, and there is no file-count gate, because neither jsDelivr nor npm documents a file-count limit.
- Estimate: about 11,000 to 12,000 files, 30 to 50 MB unpacked, and a 4 to 7 MB gzip tarball. File count is the sum of entity counts: learnsets 1,317, move-learners 834, species about 1,025, sprites about 1,025, moves about 920, items about 2,100, abilities about 310, evolution chains about 550, location areas about 1,500, forme-encounter files up to 1,317, and locations about 800. Size is the measured 9.4 MB of learnsets and 7.8 MB of move-learners, plus today's single files in the repo's `data/` folder as a proxy for the rest (`ls -l data/`: pokemon 4.3 MB, locations 1.7 MB, moves 0.6 MB, evolutions 0.3 MB, items 0.2 MB, abilities 0.1 MB), for about 24.5 MB. The forme-encounter copies, borrowed copies and fuller encounter data account for the rest of the range. The learnset files gzip about 14 to 1 (9.36 MB to 643 KB). The tarball figure assumes the whole tree compresses about half that well, about 7 to 1, because the other files hold more prose. Only the learnset and move-learner sizes are measured. Borrowed copies and encounters are not. Copies are bounded by the number of borrowing formes times the 5.7 KB median learnset file. The first build with real encounter data decides whether a file over 1 MB moves the cap or the layout.

**Contract and names.** Paths and file shapes are part of the public 0.x contract, so a rename is a schema change under the release ticket's semver rule. IDs match `^[a-z0-9]+(-[a-z0-9]+)*$` and are safe as file names everywhere. The build fails if an ID equals a reserved stem: `index` in a type directory, `meta` or `manifest` at the root, or a sibling directory name.

**Assumptions about tickets decided in parallel.**
- Sprite model: no image files ship. Sprite data lives at `sprites/{speciesId}.json`, and its contents (stored URLs or existence flags) are that ticket's call. The 11.3 MB `sprites.json` is not carried over whole.
- Pipeline and validation: output is deterministic (fixed key order, sorted arrays, no clock values in entity files), so manifest hashes are stable between identical rebuilds. `generatedAt` comes from the release input, not the clock. That ticket owns enforcing the size caps and the build checks named above.

**Handed on.**
- Client API contract: the fields each `index.json` carries, the `exports` map (including any raw `./data/*` subpath), sync or async loading, rebuilding learn records from tuples, `machines.json` and borrowed copies, and showing event moves.
- Release and versioning: adding GitHub Pages, splitting the package, telling users to pin exact CDN versions, and a stored baseline or change report so reviewers see what changed now that data isn't in git.

**Excluded:** npm only, Pages only, a Pages "latest" host, two packages in 0.x, schema-versioned paths, whole-dataset files, separate forme or appearance trees, plain learn records, an integer-indexed learnset file, `machine` on every record, pointer-only borrowed learnsets, a promise of cross-snapshot event order, forme-keyed move-learner indexes, per-area-only encounters, committing built data to git, per-file version envelopes, nulls for absent fields, and shipping images.

Timing: wall 12m, active 12m, user 0s, wait 0s, blocked 0s | grill 2m, research 4m, implement 41s, audit 4m (5 rounds) | tools 72 (26 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 138k | cost $2.94 opus-5-5 + $0.04 haiku-5-5 + $0.28 sonnet-5-5
