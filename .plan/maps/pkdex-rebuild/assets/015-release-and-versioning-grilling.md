# Release and versioning: grilling log

Ticket: [Release and versioning policy](../tickets/015-release-and-versioning.md). Auto mode: the main thread writes the questions and recommendations, and a grilling subagent decides.

## Context

- The package is `pkdex`, at 0.1.11 in package.json. It has never been published. Its only git tag is `v0.1.0`. The schema may break freely, and the version stays 0.x until the spec is implemented.
- Today `rebuild-data.yml` (manual only) rebuilds only on an @pkmn version bump, bumps the patch, commits, makes a lightweight tag and pushes it with `GITHUB_TOKEN`. The tag never leaves the runner (`--follow-tags` skips lightweight tags), and a `GITHUB_TOKEN` push can't start `publish.yml` anyway. `publish.yml` runs no tests, uses `bun publish` with a long-lived `NPM_TOKEN`, and has no provenance.
- Distribution shape: one `data/` tree ships in the npm package. jsDelivr serves it at version-pinned URLs, and a GitHub Release zip carries the same bytes. Data is gitignored build output. `data/meta.json` holds `schemaVersion`, `dataVersion`, `generatedAt`, source versions and counts. Paths and file shapes are part of the 0.x contract.
- Pipeline: fetch, transform, validate, write. A committed source manifest records @pkmn versions, the PokeAPI fetch date, row counts and hashes. A committed build manifest records counts and a hash per output file, and its shrink check compares against the last released build manifest. Each build writes an ID diff (added and removed per type), which never fails the build. `generatedAt` comes from the release input.
- PokeAPI: `GET /api/v2/meta` gives `hash` and `deploy_date`. GraphQL has no version signal and lagged REST by about 3 days in November 2026. The sprite model pins one PokeAPI/sprites commit per release.
- Events: event references (forme ID plus list index) are valid only within one `dataVersion`.
- npm trusted publishing ([research](./015-npm-trusted-publishing.md)): needs npm >= 11.5.1, Node >= 22.14 and `id-token: write`. Provenance is automatic. The package must exist on npm before a trusted publisher can be set, so the first version needs a manual or token publish. `bun publish` doesn't support provenance or OIDC. A tag pushed with `GITHUB_TOKEN` doesn't start other workflows.
- Parallel tickets: Client API contract (014) and Field inventory (017) are being resolved now. Where a release rule depends on them, state an assumption.

## Round 1
Q1. **Version fields.** The package version, `schemaVersion` and `dataVersion` all exist. What does each mean?
- A. `schemaVersion` is an integer bumped on every breaking change to paths or file shapes. `dataVersion` equals the package version string, so a zip or CDN consumer without package.json still knows the release. Source versions sit beside them in `meta.json`.
- B. `schemaVersion` is a `major.minor` string (minor for additive changes). `dataVersion` is the source snapshot date.
- C. Drop `dataVersion` and use only the package version.
Recommendation: A. An integer is enough for "can I parse this", additive changes don't stop a reader, and tying `dataVersion` to the package version makes the event-reference rule ("valid within one `dataVersion`") mean "within one release". A snapshot date can't tell two releases from the same snapshot apart (for example a schema fix).

Q2. **Semver rule.** How does a change map to a version bump?
- A. In 0.x: a breaking change to the schema (path, file shape, field removal or meaning) or to the client API bumps the minor; everything else bumps the patch, including new fields, new files and data changes. From 1.0: standard semver (breaking is major, additive schema or API is minor, data-only is patch).
- B. In 0.x every release bumps the minor.
- C. Data releases use a separate counter (for example `0.3.0+data.5` or a prerelease tag).
Recommendation: A. It's the common 0.x convention, consumers who use `^0.3.0` get data fixes and new fields without breakage, and build metadata (`+data.5`) is ignored by npm for ordering.

Q3. **ID removals and renames.** A rename at @pkmn changes an ID (ID scheme). Is a removed or renamed ID breaking?
- A. Yes. A removed or renamed ID of any entity type counts as a breaking schema-level change (minor in 0.x, major from 1.0). The ID diff lists it in the changelog. Before 1.0, the spec adds `data/renames.json` (old ID to new ID per type, cumulative), and from then on a rename covered by that table is not breaking; only a removal with no successor is.
- B. No. IDs are data; a removal is a patch with a changelog line.
- C. Yes, and there is never a renames table.
Recommendation: A. Consumers persist IDs (saved teams, URLs), so a silent patch that breaks a stored ID is the worst outcome. The renames table keeps @pkmn display-name fixes from forcing a major after 1.0.

Q4. **How the bump is chosen.** Who decides patch vs minor for a release?
- A. The release workflow computes it: minor (0.x) when `schemaVersion` in the build differs from the last release's `meta.json`, when the client API declarations (`dist/*.d.ts`) differ in a breaking way per an API report, or when the ID diff has removals; patch otherwise. A `bump` input (`auto`, `patch`, `minor`, `major`) on manual runs overrides it, and `major` is only accepted by hand.
- B. A human always picks it on `workflow_dispatch`.
- C. Changesets files in each PR decide it.
Recommendation: A. Scheduled data releases must run without a person, and the three signals are mechanical. The override covers anything the detector misses. The API-report tool is the Client API contract ticket's concern; this ticket assumes one exists that can tell additive from breaking.

Q5. **Changelog.** How is it written?
- A. `CHANGELOG.md` in Keep a Changelog form. Code and schema changes go in a hand-written `## Unreleased` section in the same commit as the change. The release workflow moves `Unreleased` under the new version heading and appends a generated `### Data` part: source versions old to new, record counts per type old to new, IDs added and removed per type (from the ID diff), and the count of changed files per type (from the build manifest hashes). The GitHub Release body is that version's section, and the full machine-readable report (`changes.json`) is attached to the release.
- B. Generated entirely from conventional commits.
- C. Changesets.
Recommendation: A. The data part has no commits behind it (scheduled rebuilds), so it must be generated from the manifests, and that same diff answers the Distribution shape hand-on "a stored baseline or change report so reviewers see what changed now that data isn't in git".

Q6. **Baseline for diffs.** What is "the last release" that the shrink check, ID diff and data changelog compare against?
- A. The build manifest, source manifest and an ID list committed in the release commit that the tag points to. The workflow reads them from the most recent `v*` tag (`git show <tag>:<path>`). No baseline (first release) skips the comparisons and says so.
- B. Download the previous npm tarball and diff it.
- C. Store baselines as workflow artifacts.
Recommendation: A. Git is already where the manifests live (Pipeline ticket), tags are permanent, and artifacts expire. The ID list is needed because the build manifest holds hashes per file, and per-file names give the IDs for keyed types; if the manifest's file list is enough, no separate ID list is stored.

Q7. **Workflow shape.** What replaces `rebuild-data.yml` and `publish.yml`?
- A. Two workflows. `ci.yml` runs on push and pull request: frozen install, typecheck, the five Pipeline suites on the fixture cache (no network), and the toId lint. `release.yml` is the only release path, with two jobs. The **build** job: frozen install, fetch, transform, validate, write, `bun test`, typecheck, compile, `npm pack`, the packed-artifact smoke test, size caps, the version and changelog step; it uploads the tarball, the data zip, `changes.json` and the release commit as artifacts. The **publish** job: push the release commit and an annotated tag together (`git push --atomic`), `npm publish <tarball>` with OIDC, then create the GitHub Release with the zip and a SHA-256 checksum. Each publish step is idempotent (skip when the tag, npm version or release already exists), so "Re-run failed jobs" finishes a half-done release from the same bytes. `concurrency: release` stops two runs racing. The old workflows and `NPM_TOKEN` are deleted.
- B. One job does everything.
- C. Keep a tag-triggered publish workflow and push the tag with a PAT or app token.
Recommendation: A. One workflow removes the `GITHUB_TOKEN` trigger gap. Splitting build and publish means a failed publish reruns with the exact built bytes instead of refetching sources that may have changed. Pushing the tag before publishing means a failed push leaves nothing on npm; a publish failure after the push is finished by the rerun.

Q8. **Rebuild triggers.** What starts `release.yml`?
- A. `workflow_dispatch` (inputs: `bump`, `force`) and a weekly schedule. The scheduled run starts with a cheap check job that compares three signals against the last release's source manifest: the @pkmn versions in the lockfile, PokeAPI `/api/v2/meta` `hash`, and PokeAPI/sprites HEAD. It continues only if one differs (or `force`). A PokeAPI `meta` change is acted on only once its `deploy_date` is at least 4 days old, to cover the GraphQL lag. After the build, if every output file hash equals the baseline, the run stops without a release. @pkmn bumps reach the lockfile through a Dependabot or Renovate PR, which `ci.yml` tests before merge.
- B. Weekly unconditional rebuild and release.
- C. Only manual.
Recommendation: A. It fixes "only @pkmn bumps trigger a rebuild", never ships empty releases, and keeps dependency bumps reviewed. The release workflow itself never edits the lockfile.

Q9. **Publish auth and provenance.** How does the workflow authenticate to npm?
- A. npm trusted publishing (OIDC) from `release.yml`, publishing with the npm CLI (Node >= 22.14, npm >= 11.5.1) after building with bun. Provenance is automatic. `permissions: id-token: write, contents: write`. The first version can't use OIDC because the package must exist first: the maintainer publishes it once by hand (with 2FA), then registers `release.yml` as the trusted publisher and turns off token publishing in the package settings. The data zip gets a GitHub artifact attestation (`actions/attest-build-provenance`).
- B. A granular automation token in `NPM_TOKEN` with `--provenance`.
- C. Keep `bun publish` with a token.
Recommendation: A. No long-lived secret, provenance links the tarball to the commit and workflow, and npm's write tokens are capped at 90 days anyway. The one manual first publish is part of "the release itself", which the map puts out of scope; the spec just records the steps.

Q10. **Version numbering from here.** What version does the rebuilt pkdex first ship as, and how is 1.0 reached?
- A. The first rebuilt release is `0.2.0`, with `schemaVersion` 1. The release workflow writes the version into package.json; between releases it holds the last released version. 0.1.1 to 0.1.11 were never published and are not reused. 1.0 is a manual `major` run, taken once the spec is implemented and the renames table exists. `schemaVersion` keeps counting across 1.0; it doesn't reset.
- B. Start at `1.0.0`.
- C. Continue at `0.1.12`.
Recommendation: A. 0.1.x has history that doesn't match the new schema; a fresh minor makes that clear, and the map Notes keep 0.x until the spec is implemented.

Q11. **Bad releases.** What happens when a release ships broken data?
- A. Fix forward: a new patch (or minor if the fix is breaking), and `npm deprecate pkdex@<bad>` with a message naming the fix. Never `npm unpublish` (jsDelivr keeps serving cached files, and npm blocks reuse of the version). The GitHub Release is marked with a warning, not deleted.
- B. Unpublish within 72 hours.
Recommendation: A. jsDelivr version-pinned URLs are cached for a year, so unpublishing doesn't remove the bytes anyway.

Q12. **Distribution hand-ons.** The Distribution shape ticket handed these on: GitHub Pages, splitting the package, telling users to pin exact CDN versions.
- A. No Pages site; it stays the fallback if jsDelivr objects, deployed from the same release job. No package split in 0.x; revisit only if the unpacked package nears the 100 MB cap or installs draw complaints, and a split would need the client to declare the `schemaVersion` it reads. The docs tell CDN users to pin an exact version (`pkdex@0.4.2`) and warn that range or `@latest` URLs can change shape under them.
- B. Add Pages now as a second channel.
Recommendation: A. It matches the Distribution decision, and Pages adds a deploy step without a user.

### Round 1 decisions (grilling subagent)

- Q1: A. The workflow writes `meta.json` after the bump is computed, and the no-change check ignores `meta.json`.
- Q2: A. A removed or renamed ID is a minor in 0.x. New fields and files are a patch in 0.x.
- Q3: A. The renames table is hand-curated. Until an entry exists, a rename counts as a removal.
- Q4: A, changed. The API report is committed in the release commit and read from the baseline tag. A fourth signal: a path in the baseline build manifest that is missing now bumps the minor. `major` only by hand.
- Q5: A. The workflow edits `CHANGELOG.md` in the release commit. An empty `Unreleased` is valid for a data-only release.
- Q6: A, changed. The baseline is the highest semver `v*` tag whose commit holds a build manifest (`v0.1.0` has none, so it counts as no baseline). A `baseline` input overrides it. A sorted ID list per type is committed in the release commit.
- Q7: A, plus: the publish job runs in a `release` GitHub Environment that the trusted publisher is pinned to, and it runs none of the build's code. If `main` moved, the atomic push fails and the whole run is re-run. `ci.yml` and `release.yml` share one build recipe.
- Q8: A, changed. The source manifest must also record PokeAPI `meta.hash`, `deploy_date` and the sprites commit. The age gate needs a cap, or a REST/GraphQL consistency check instead.
- Q9: A. Bootstrap: the first run builds and uploads the tarball without publishing; the maintainer publishes that tarball by hand with 2FA, registers the trusted publisher, and re-runs the publish job.
- Q10: A. The first run uses `bump=minor` (0.1.11 to 0.2.0).
- Q11: A, plus `npm dist-tag add pkdex@<last-good> latest` when no fix is ready.
- Q12: A. `schemaVersion` is what a future split client would declare.

## Round 2

Q13. **Keeping `schemaVersion` honest.** What stops a breaking shape change from shipping without a `schemaVersion` bump?
- A. The build writes a committed schema fingerprint: the path patterns per type plus, per entity type, each field's name, JSON type and optionality, taken from the field inventory's machine-readable field list. The release step diffs it against the baseline. A removed path pattern, a removed field, a changed type or a field that went from required to optional fails the run unless `schemaVersion` went up. Added optional fields and added path patterns pass as a patch. Assumption: Field inventory (017) produces a machine-readable field list (or JSON Schemas) the build can read; if it doesn't, the fingerprint is derived from the TypeScript record types.
- B. Review only: the PR author bumps `schemaVersion` by hand, with no check.
Recommendation: A. It makes Q4's schema signal mechanical, and it catches the case the subagent named.

Q14. **API signal.** How does the release tell a breaking client API change from an additive one?
- A. Two sources, either of which forces a minor in 0.x: a committed API report (for example an API Extractor `.api.md`) diffed against the baseline tag's copy, where a removed or changed export is breaking; and a `### Breaking` heading in the hand-written `Unreleased` changelog section. Assumption: Client API contract (014) adopts an API report tool. If it doesn't, the changelog heading is the only API signal.
- B. Only the changelog heading.
Recommendation: A. The heading covers behavior changes no report can see, and the report catches the ones nobody wrote down.

Q15. **Where the release commit goes.** The repo has no PRs and no branch protection today.
- A. The release commit (version, `CHANGELOG.md`, manifests, ID lists, fingerprint, API report) is pushed to `main` with `GITHUB_TOKEN`. If branch protection or a ruleset is added later, it must let the GitHub Actions app bypass it for this workflow. A non-fast-forward push fails the run, which is re-run whole.
- B. The release commit lives only on the tag (a commit off `main`), and `main` never carries the version bump.
Recommendation: A. B leaves `main`'s package.json and changelog stale, and the next release would have to merge the tag back.

Q16. **GraphQL lag and scheduled publishing.**
- A. The fetch stage checks consistency: for a fixed set of entity types (pokemon, pokemon species, move, item, version group, location area) the REST list `count` must equal the GraphQL aggregate count. A mismatch ends the run as skipped ("PokeAPI GraphQL behind REST"), not failed, and the next scheduled run retries. The age gate is dropped. Scheduled runs publish on their own for patch and minor bumps. A scheduled run whose bump would be major stops before publishing and opens an issue with the change report.
- B. Keep the 4-day age gate with a 14-day cap, and publish on its own.
- C. Scheduled runs only open a draft release for a human to approve.
Recommendation: A. A count check measures the lag directly instead of guessing at it, and it can't starve. Caret ranges don't cross a 0.x minor, so an automatic minor can't break a `^0.2.0` consumer, while a major always gets a human.

Q17. **Schedule keep-alive.** GitHub disables scheduled workflows in a public repo after 60 days with no repository activity.
- A. Accept it. Release commits and merged dependency PRs count as activity, so a quiet stretch long enough to disable the schedule means nothing changed. The docs for maintainers say how to re-enable it. No keep-alive commits.
- B. Add a keep-alive action that commits on a timer.
Recommendation: A. Keep-alive commits are noise.

Q18. **Pre-releases.** Should schema changes ship as `next` pre-releases (`0.3.0-next.1` under the `next` dist-tag) before the minor?
- A. No. The CI build artifact (tarball and zip from `ci.yml` on a branch) is the preview. Only the `latest` dist-tag is used in 0.x.
- B. Yes, a `next` channel from a manual `prerelease` bump.
Recommendation: A. Nobody depends on pkdex yet, and a second channel adds a dist-tag rule and a baseline question (does a pre-release count as a baseline?) with no user.

### Round 2 decisions (grilling subagent)

- Q13: A, plus `ci.yml` checks that the committed fingerprint matches what the build derives. Meaning changes the fingerprint can't see go under the `### Breaking` heading.
- Q14: A. The heading also declares a meaning change to a field. If 014 adopts no report tool, the heading is the only API signal.
- Q15: A. A `GITHUB_TOKEN` push doesn't start `ci.yml`, which is fine because the release build tested that commit.
- Q16: A, changed. The count check must pass at the baseline release (so a type GraphQL never exposes is caught once, not skipped forever). Three consecutive skipped runs open an issue. `force` bypasses the check. `auto` never yields a major, so "a scheduled major stops" only matters from 1.0. Equal counts are a lag proxy, not proof the content matches.
- Q17: A. Failed and skipped scheduled runs report through the Q16 issue.
- Q18: A. A pre-release channel can be added later without a format change.

### Closed by the main thread

- Consecutive skips before an issue: 3. The aggregate counts exist: the Pipeline ticket already requires every paged query's row count to equal the GraphQL aggregate count from the same run, so the six types use those same aggregates.
- If Field inventory produces no machine-readable field list, the fingerprint comes from the TypeScript record types.

- Audit round 1 refinements: the `### Breaking` heading splits into `### Breaking (schema)`, which fails the release unless `schemaVersion` went up, and `### Breaking (API)`. The Q9 bootstrap publishes a deprecated placeholder (`0.2.0-bootstrap.0`) by hand only to create the package, registers the trusted publisher, and then runs `release.yml` with `bump=minor` within 2 days. That way `0.2.0` is the first OIDC publish and validates the config before npm's 2-day expiry (audit round 2). Nothing is pushed before the version exists on npm.

Frontier empty. Grilling done.
