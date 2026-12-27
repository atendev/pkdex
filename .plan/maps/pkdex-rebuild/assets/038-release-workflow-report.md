# Release workflow decision report

Ticket: Implement release and versioning. Branch `t3/release-workflow-h1`, continued from `t3/release-workflow` at `6c91683`. Audit: single mode, Claude seat only. Round 1 DISAPPROVE 6, round 2 APPROVE 8.

No CI run was started and nothing was published, tagged or released. The local dry run is described under Evidence.

## Decisions

**1. Release modules (earlier thread).** `scripts/release/` holds semver, baseline pick, changelog roll, fingerprint, manifest, ID and API diffs, the bump decision, and the source-change and lag checks. `bun run release <check|lag|skip-streak|fingerprint|plan|apply|snapshot>` drives them, with 46 unit tests in `tests/release/`. Made by the implementer.

**2. `release.yml` calls `ci.yml`.** Question: duplicate the CI gates, copy them into `release.yml`, or call `ci.yml`. Chosen: `ci.yml` gained `workflow_call`, and the `gates` job in `release.yml` calls it, so a release never runs a weaker set of gates than a push. `ci.yml` also gained `bun run release fingerprint --check`, as spec 16.5 asks. Made by the implementer.

**3. Job layout.** `gates`, `check` (scheduled runs only), `build`, `smoke`, `publish`, plus `lag-skipped` and `notify`. The spec names three jobs (check, build, publish). `smoke` is split out so the Node matrix reuses the build job's tarball. `lag-skipped` and `notify` hold the issue steps. Made by the implementer.

**4. Build job order.** Lag check, build, plan, apply, `generate`, second build offline (so `meta.json` carries the new `dataVersion`), `bun test` with `PKDEX_REQUIRE_DATA=1`, typecheck, snapshot of the fingerprint, ID list and API report, compile, `npm pack`, smoke on that tarball, data zip with SHA-256, release commit, git bundle. The `dataVersion` and `package.json` version are asserted equal to the planned version before packing (audit finding 7). Made by the implementer.

**5. Node 22.12 and LTS (folds in ticket 053).** Question: run the whole check on both Node versions, or only what depends on Node. Chosen: tests run under Bun, so the Node version matters only to the client's `node` entry. The `smoke` matrix (`22.12`, `lts/*`) installs the build job's tarball and reads its data on each, through `scripts/smoke-pack.ts --tarball`. `PKDEX_REQUIRE_DATA=1` is set in the build job so data tests fail instead of skipping, and `tests/client/pack.test.ts` runs there. Ticket 053 closes in the Answer. Made by the implementer. Audit finding 3 asked for the full checks on both versions. Declined as minor.

**6. `smoke-pack.ts --tarball`.** The script now installs a given tarball instead of packing its own, and reads the file list with `tar -tzf`. With no flag it behaves as before, so `pack.test.ts` is unchanged. Made by the implementer.

**7. Publish job.** Runs in the `release` environment with `contents: write`, `id-token: write` and `attestations: write` (the attestation action needs the last one, and spec 16.5 lists only the first two). It runs none of the build's code: it fetches the bundle, pushes `main` and the annotated tag together with `git push --atomic`, runs `npm publish <tarball> --provenance`, then creates the GitHub Release and attests the data zip. Each step skips when the tag, the npm version or the release already exists. Made by the implementer.

**8. Dry run mode.** The publish job needs `github.ref == refs/heads/main`. A run from any other branch builds, tests and packs but cannot publish. Question: add a `dry-run` input instead. Chosen: the ref guard, because it adds no input to get wrong and the push could not succeed from another branch anyway. Made by the implementer.

**9. Schedule, failure and skip issues.** Weekly cron (Monday 06:00 UTC). The `lag-skipped` job counts past scheduled runs through `gh` and `bun run release skip-streak` and opens an issue on the third skip in a row. The `notify` job opens an issue on any failed scheduled run, and on a stop (a would-be major from 1.0). Made by the implementer.

**10. Tarball size (ticket 050).** The pack step writes the tarball size, data zip size and data file count to the job step summary. Spec 13.6 wants the size in the build report. The release check records it, which is the alternative the ticket allows, so ticket 050 can close. Made by the implementer.

**11. The 0.2.0 bump is not committed.** Question: commit `package.json` 0.2.0 and the rolled changelog to this branch, as the brief asked, or leave the version alone. Spec 16.7 says the first release comes from a `release.yml` run with `bump=minor` that takes 0.1.11 to 0.2.0, and spec 16.1 says `main` holds the last released version. A committed 0.2.0 would make that run compute 0.3.0. Chosen: leave `package.json` at 0.1.11. The branch commits only what a release needs and the tree lacks: the refreshed `manifests/build-manifest.json` (it lacked `location-areas/index.json`) and the matching `manifests/schema-fingerprint.json`. Local evidence that the run yields 0.2.0 is under Evidence. Made by the implementer. The master should note the brief and spec disagree here.

**12. Wizard.** `scripts/wizard.sh` has five stages: create the `release` environment, publish and deprecate the bootstrap placeholder, register the trusted publisher on npm, start the first run, check the result. It stores no value, because the workflow needs no secret. `docs/maintaining.md` links it. Made by the implementer. Audit finding 5 asked about the `git checkout` in stage 2. Declined as minor, because the stage says to use a clean checkout.

**13. Old workflows.** `rebuild-data.yml` and `publish.yml` are deleted. No `NPM_TOKEN` reference remains outside the plan files. Made by the implementer.

## Audit

Round 1 (DISAPPROVE 6, two blocking, five minor):
- Blocking, no `release.yml` run shown. Rebutted: the brief forbids starting CI. The local dry run below covers the same sequence, and the lag check ran live.
- Blocking, the bump reads the committed API report. Rebutted: `tests/client/api-report.test.ts` fails when `api/pkdex.d.ts` is stale, it runs in `ci.yml`, and `build` needs `gates`.
- Fixed: nothing asserted `dataVersion` equals the package version in the workflow. Added.
- Declined, minor: the Node matrix runs only the smoke (decision 5), the covered-rename set is flat across types (`diffIds` still flags the removal), the wizard checkout command (decision 12), and the preview artifacts that spec 16.5 puts in `ci.yml`. The last is outside the ticket and is listed as surfaced.

Round 2 (APPROVE 8, five minor): the seat accepted both rebuttals and the dataVersion fix. It repeated the declined Node matrix, covered-rename, wizard and preview-artifact points, and asked that the workflow be run from the branch before merge, since only a local dry run exists. Declined: the brief forbids starting CI, and the master runs it on the merged batch. Minor problems declined: five.

## Evidence

Local, on this branch: `bun run build --offline` writes 11,917 files. `release lag` against live PokeAPI gives `lag=false`. `release plan --bump minor` gives `release=true`, `version=0.2.0`, `stop=false`. `release apply` writes 0.2.0 and rolls the changelog from `Unreleased`. After the second build, `data/meta.json` holds `dataVersion` 0.2.0. `bun test tests` 562 pass with `PKDEX_REQUIRE_DATA=1`. `bun run typecheck` and `bun run docs:check` pass. `npm pack` gives a 5.8 MB tarball, and `bun scripts/smoke-pack.ts --tarball` on it prints `ok`. Both workflow files parse as YAML. `actionlint` and `shellcheck` are not installed here, so neither ran. After the run the apply step was reverted (decision 11).
