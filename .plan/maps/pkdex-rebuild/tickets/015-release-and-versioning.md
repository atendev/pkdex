---
type: grilling
blocked_by: [013-distribution-shape]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:11:48Z
assets: []
---

# Release and versioning policy

## Question

How are data and schema versioned and released?
- semver rules for a data change vs a schema change
- a schema version field
- a changelog
- one workflow (rebuild, test, publish, release) instead of bot-pushed tags that never start `publish.yml`
- rebuild triggers (PokeAPI changes, not just @pkmn bumps)
- npm provenance

Evidence: [04-packaging-api.md](../assets/review/04-packaging-api.md), [01-ingestion-core.md](../assets/review/01-ingestion-core.md).

## Answer

pkdex releases come from one workflow, `release.yml`, which rebuilds, tests, versions and publishes in one run. The workflow picks the version bump itself from four mechanical signals plus a changelog heading. Each release commit stores the baseline that the next release diffs against. Publishing uses npm trusted publishing, so provenance comes with it. The first rebuilt release is `0.2.0` with `schemaVersion` 1. Grilling log: [015-release-and-versioning-grilling.md](../assets/015-release-and-versioning-grilling.md). Publishing research: [015-npm-trusted-publishing.md](../assets/015-npm-trusted-publishing.md).

**Version fields.**
- `schemaVersion` in `meta.json` is an integer. It goes up on every breaking change to paths, file shapes or field meanings, and never resets, including at 1.0.
- `dataVersion` equals the release's package version string, so a zip or CDN consumer without package.json still knows which release it holds. That makes the Distribution rule "event references are valid only within one `dataVersion`" mean "within one release".
- The workflow writes `meta.json` after it computes the bump. The no-change check ignores `meta.json`, because `generatedAt` and `dataVersion` change on every run.

**Semver rule.** A breaking change is any of these:
- a removed or moved path
- a removed or retyped field, or a required field that became optional
- a changed field meaning
- a removed or renamed ID with no renames-table entry
- a removed or changed client export

In 0.x a breaking change bumps the minor, and everything else bumps the patch, including new fields, new files, new entities and data value changes. From 1.0, normal semver applies: breaking is major, additive schema or API changes are minor, and data-only changes are patch. A caret range (`^0.2.0`) never crosses a 0.x minor, so an automatic minor can't break such a consumer.

**IDs.** This answers the ID scheme hand-on. A removed or renamed ID of any type is breaking. The detector can't tell a rename from a removal plus an addition, so a rename counts as a removal until someone writes an entry for it. Before 1.0 the spec adds `data/renames.json`, a hand-curated, cumulative old-to-new map per type. From then on a rename listed there is not breaking. Only a removal with no successor is.

Superseded by [Renames table timing](./025-renames-table-timing.md): the table ships from `0.2.0`, starting empty.

**How the bump is chosen.** The workflow compares the build against the baseline release. Any one of these forces a minor in 0.x:
1. `schemaVersion` differs from the baseline's `meta.json`.
2. The schema fingerprint diff is breaking. The build writes a committed fingerprint: path patterns per type, plus each entity type's fields with JSON type and optionality. A breaking fingerprint diff without a `schemaVersion` bump fails the run. Added optional fields and added path patterns pass as a patch. `ci.yml` checks that the committed fingerprint matches what the build derives, so a stale one can't pass.
3. A path in the baseline build manifest is missing from the new one.
4. The ID diff has a removal.
5. The API report diff shows a removed or changed export.
6. The hand-written changelog `Unreleased` section has a `### Breaking (schema)` or `### Breaking (API)` heading.

`### Breaking (schema)` is how a change in a field's meaning is declared, since no fingerprint can see it. The release fails when that heading is present and `schemaVersion` did not go up, so a consumer that checks `schemaVersion` sees every breaking data-tree change, meaning changes included. `### Breaking (API)` covers client-only changes and needs no `schemaVersion` bump. Otherwise the bump is a patch. Manual runs take a `bump` input (`auto`, `patch`, `minor`, `major`). `major` is accepted only from that input, so `auto` never produces a major in 0.x. From 1.0, a scheduled run whose bump would be major stops before publishing and opens an issue with the change report.

**Changelog.** `CHANGELOG.md` uses the Keep a Changelog layout.
- Code and schema changes go into a hand-written `## Unreleased` section in the same commit as the change.
- The release step moves `Unreleased` under the new version heading and appends a generated `### Data` part: source versions old to new, record counts per type old to new, IDs added and removed per type, and changed files per type from the build manifest hashes. An empty `Unreleased` is valid for a data-only release.
- The GitHub Release body is that version's section, and the full change report ships beside it as `changes.json`.
- This answers the Distribution hand-on about a stored baseline and a change report, now that data isn't in git.

**Baseline release.** The baseline is the highest semver `v*` tag whose commit holds a build manifest. The old lightweight `v0.1.0` has none, so the first release has no baseline: it skips the comparisons and says so in the build report. A `baseline` input overrides the choice, for example when a tagged release turned out to be bad. Each release commit holds:
- the source manifest
- the build manifest
- a sorted ID list per type
- the schema fingerprint
- the API report
- package.json at the new version
- `CHANGELOG.md`

The workflow reads the baseline copies with `git show <tag>:<path>`. The Pipeline shrink check uses the same baseline.

**Source manifest additions.** These amend the Pipeline ticket's source manifest so the triggers below can be computed: the PokeAPI `/api/v2/meta` `hash` and `deploy_date` at fetch time, and the sprite commit (already pinned per release by the Sprite model).

**Workflows.** `rebuild-data.yml`, `publish.yml` and the `NPM_TOKEN` secret are deleted. Two workflows replace them, and they share one build recipe (one script or composite action) so they can't drift.
- `ci.yml` runs on push and pull request: frozen install, typecheck, the five Pipeline suites on the source fixtures (no network), the `toId` lint and the fingerprint freshness check. It uploads the packed tarball and data zip as artifacts. Those artifacts are the preview of a schema change. There is no `next` pre-release channel in 0.x, and one can be added later without a format change.
- `release.yml` is the only release path. It sets `concurrency: release` so two runs can't race, and it has three jobs:
  1. **check** (scheduled runs only) compares trigger signals against the baseline and decides whether to build.
  2. **build**: frozen install, fetch, transform, validate, write, `bun test`, typecheck, compile, `npm pack`, the packed-artifact smoke test, the size caps, then the bump, `meta.json`, changelog and release commit. If every output file hash except `meta.json` equals the baseline, the run ends with no release. Otherwise it uploads the tarball, the data zip with its SHA-256 file, `changes.json` and the release commit as artifacts.
  3. **publish** runs in a `release` GitHub Environment and runs none of the build's code. It pushes the release commit to `main` and the annotated tag together with `git push --atomic`. Then it runs `npm publish <tarball>` with the npm CLI (Node >= 22.14, npm >= 11.5.1, `permissions: id-token: write, contents: write`). Then it creates the GitHub Release with the zip, the checksum, `changes.json` and an artifact attestation for the zip (`actions/attest-build-provenance`).
- Every publish step skips when its result already exists (tag, npm version or GitHub Release). "Re-run failed jobs" then finishes a half-done release from the same bytes instead of refetching sources that may have moved.
- The push goes first, so a failed push leaves nothing on npm. If `main` moved after the build, the atomic push fails as non-fast-forward and the whole run is re-run.
- A push made with `GITHUB_TOKEN` doesn't start `ci.yml`. That's acceptable because the build job already tested that exact commit.
- `main` has no branch protection today. If a ruleset is added, it must let the GitHub Actions app bypass it for this workflow.

**Rebuild triggers.** `release.yml` runs on `workflow_dispatch` (inputs `bump`, `force`, `baseline`) and on a weekly schedule. The scheduled check job continues only when one of these differs from the baseline's source manifest:
- the @pkmn versions in the lockfile
- the PokeAPI `meta.hash`
- the PokeAPI/sprites HEAD

`force` skips the check. @pkmn bumps reach the lockfile only through a Dependabot or Renovate PR that `ci.yml` tests. The release workflow never edits the lockfile.

**GraphQL lag.** GraphQL can trail REST by days. The fetch stage compares the REST list `count` with the GraphQL aggregate count for pokemon, pokemon species, move, item, version group and location area. It uses the same aggregates the Pipeline ticket already requires for paging.
- A mismatch ends the run as skipped ("PokeAPI GraphQL behind REST"), not failed, and the next scheduled run retries.
- The check must pass at the baseline, so a type that GraphQL never exposes fails once and loudly instead of skipping forever.
- Three skipped scheduled runs in a row open an issue, and so does any failed scheduled run. `force` bypasses the check.
- Equal counts are a proxy for lag. They don't prove the content matches.

**Schedule keep-alive.** GitHub disables a public repo's scheduled workflows after 60 days with no repository activity. That's accepted. Release commits and merged dependency PRs count as activity, so a quiet stretch that long means nothing changed. The maintainer docs explain how to turn the schedule back on. There are no keep-alive commits.

**Publish auth and provenance.** npm trusted publishing (OIDC) from `release.yml`, pinned to the `release` environment. Provenance is generated automatically for a public repo and package on GitHub-hosted runners, and package.json `repository.url` must match the GitHub repo exactly (it does today). bun builds and npm publishes, because `bun publish` supports neither provenance nor OIDC. The package must exist on npm before a trusted publisher can be registered, so the first release bootstraps by hand:
1. The maintainer publishes a placeholder by hand with 2FA: `0.2.0-bootstrap.0`, packed from `main`, with `npm publish --tag bootstrap`. Then they run `npm deprecate` on it with "placeholder, use 0.2.0 or later". It is never tagged in git and never becomes a baseline. If npm points `latest` at it, the 0.2.0 publish moves `latest` on.
2. The maintainer registers `release.yml` and the `release` environment as the trusted publisher, and turns off token publishing in the package settings.
3. Within 2 days, run `release.yml` with `bump=minor`. npm expires a trusted-publisher config that has no successful publish within 2 days. Under `auto` the version would go from 0.1.11 to 0.1.12, so the input is needed to reach `0.2.0`. That run publishes `0.2.0` through OIDC, which validates the config, and pushes the release commit and tag in the normal order.
4. If that run can't succeed within the 2 days, the maintainer deletes the expired config and registers it again before the next try.

So `0.2.0` is the first real release and the first OIDC publish. The publish job pushes before it publishes, as in every release. If the npm step fails, for example on an expired config, the `v0.2.0` tag exists without the npm version until "Re-run failed jobs" finishes the publish from the same tarball.

The manual publish is part of "the release itself", which the map keeps out of scope. The spec records the steps.

**Version numbering.** The first rebuilt release is `0.2.0` with `schemaVersion` 1. Versions 0.1.1 to 0.1.11 were never published and are not reused. The workflow writes the version into package.json, so between releases `main` holds the last released version. 1.0 is a manual `major` run, taken once the spec is implemented and the renames table exists.

Superseded by [Renames table timing](./025-renames-table-timing.md): the table exists from `0.2.0`, so the gate is the implemented spec.

**Bad releases.** Fix forward with a new patch, or a minor if the fix is breaking. Then run `npm deprecate pkdex@<bad>` with a message naming the fix. If no fix is ready, `npm dist-tag add pkdex@<last-good> latest` moves `latest` back. Never run `npm unpublish`: jsDelivr keeps serving its cached files for a year, and npm blocks reusing the version. The GitHub Release stays up with a warning added to its body.

**Distribution hand-ons.**
- GitHub Pages: none. It stays the fallback if jsDelivr objects to data-API traffic, and would then be deployed from the publish job using the same zip.
- Package split: none in 0.x. Revisit only if the unpacked package nears the 100 MB cap or installs draw complaints. A split client would declare the `schemaVersion` it reads.
- CDN pinning: the docs tell CDN users to pin an exact version (`pkdex@0.4.2`) and warn that range or `@latest` URLs can change shape under them.
- Event IDs: content-derived event IDs stay deferred until a consumer needs them.

**Assumptions about tickets decided in parallel.**
- Client API contract: it adopts an API report tool (for example an API Extractor `.api.md`) that is committed and can be diffed. If it doesn't, the `### Breaking (API)` heading is the only API signal. That ticket also owns `engines` and the client's check of `schemaVersion`.
- Field inventory: it produces a machine-readable field list (or JSON Schemas) per entity type that the fingerprint reads. If it doesn't, the fingerprint is derived from the TypeScript record types.

**Excluded:** keeping a tag-triggered publish workflow; a PAT or app token for tags; `bun publish`; a long-lived npm token; a single publish-and-build job; a human picking every bump; changesets; conventional-commit changelogs; a separate data version counter or `+data` build metadata; a snapshot date as `dataVersion`; a `major.minor` schema version; treating ID removals as patches; baselines in workflow artifacts or the previous npm tarball; release commits kept off `main`; an unconditional weekly release; a fixed age gate for PokeAPI deploys; draft releases for scheduled runs; keep-alive commits; a `next` channel; `npm unpublish`; a Pages site now; splitting the package in 0.x.

Timing: wall 9m, active 9m, user 0s, wait 0s, blocked 0s | grill 4m, research 1m, implement 59s, audit 2m (3 rounds) | tools 75 (38 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 131k | cost $2.60 opus-5-5 + $0.55 sonnet-5-5 + $0.02 haiku-5-5
