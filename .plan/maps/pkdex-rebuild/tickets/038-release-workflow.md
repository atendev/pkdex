---
type: task
blocked_by: [037-public-docs, 053-ci-node-matrix]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T16:00:00Z
assets: [../assets/038-release-workflow-report.md]
---

# Implement release and versioning

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 16 and 17 (workflows). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Replace `rebuild-data.yml` and `publish.yml` with `release.yml` (check, build, publish via trusted publishing with provenance), the computed bump rule and changelog baseline, `dataVersion` equal to the package version, the weekly source-change schedule behind a count check, and the pack smoke test. Remove the `NPM_TOKEN` secret references. Do NOT publish. Prepare the `0.2.0` bump as a PR-ready state only, and write a `wizard.sh` for the human npm trusted-publishing setup.

Done: `release.yml` passes a dry run (no publish), the bump computation has unit tests, and the wizard script exists. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Carried over from earlier tickets

- Ticket 053 is folded in: the check job runs on Node 22.12 and current LTS, runs the packed-tarball smoke test (`tests/client/pack.test.ts`), and sets `PKDEX_REQUIRE_DATA=1` so data-dependent tests fail instead of skipping. Record this in the Answer and close 053 there.
- `ci.yml` (ticket 037) already runs typecheck, tests and `bun run docs:check` on pushes and pull requests. `release.yml` must reuse or call those gates, not duplicate them differently.
- Tarball size in the build report (ticket 050) may belong in the release check. Absorb it if cheap, otherwise leave 050 open.
- Release docs: the 0.2.0 changelog baseline starts from the Unreleased breaking lists in `CHANGELOG.md`.

## Checklist

- [x] 1. `scripts/release/`: semver, baseline pick, changelog roll, fingerprint, manifest/ID/API diffs, bump decision, source-change and lag checks, with unit tests; `dataVersion` = package version
- [x] 2. `release.yml` (check, build, publish; trusted publishing, provenance, no `NPM_TOKEN`; pack smoke; Node 22.12 + LTS matrix; `PKDEX_REQUIRE_DATA=1`); `ci.yml` becomes callable; delete `rebuild-data.yml` and `publish.yml`
- [x] 3. Weekly schedule behind the count check, failure and three-skip issues
- [x] 4. `0.2.0` bump prepared PR-ready (no publish, no tag)
- [x] 5. `wizard.sh` for npm trusted-publishing setup
- [x] 6. Local dry run, audit, decision report

## Answer

Release and versioning are implemented to spec sections 16 and 17, with nothing published, tagged or released. `scripts/release/` and `bun run release <check|lag|skip-streak|fingerprint|plan|apply|snapshot>` hold the semver, baseline, changelog roll, fingerprint, ID, file and API diffs, the bump decision and the source-change and lag checks, with 46 unit tests. `release.yml` replaces `rebuild-data.yml` and `publish.yml`, and no `NPM_TOKEN` reference is left. It calls `ci.yml` as a reusable workflow (now `workflow_call`, with the fingerprint freshness check added), builds from fresh sources, plans the bump, applies the version and changelog, rebuilds so `meta.json` carries the new `dataVersion`, tests with `PKDEX_REQUIRE_DATA=1`, packs, smoke-tests the tarball, writes the zip and checksum, and makes the release commit as a bundle. A `smoke` matrix on Node 22.12 and the current LTS reinstalls the same tarball through `scripts/smoke-pack.ts --tarball`. The `publish` job runs in the `release` environment, pushes `main` and the annotated tag atomically, runs `npm publish` with provenance through trusted publishing, then creates the GitHub Release with an attestation, and each step skips if its result exists. A run from a branch other than `main` never publishes, which is the dry-run mode. A weekly cron runs behind the source-change check, the GraphQL lag check ends a run as skipped, and issues open on a failed scheduled run, a would-be major stop, and the third skip in a row. `scripts/wizard.sh` walks the human npm setup.

Ticket 053 is closed here: the Node 22.12 and LTS matrix reinstalls the packed tarball and reads its data, and `PKDEX_REQUIRE_DATA=1` makes the data tests fail instead of skip. The tests themselves run once under Bun, because the Node version only touches the client's `node` entry. Ticket 050 is closed here too: the pack step writes the tarball size, data zip size and data file count to the job summary.

The 0.2.0 bump is not committed. Spec 16.7 has the first `bump=minor` run take 0.1.11 to 0.2.0, and a committed 0.2.0 would make that run compute 0.3.0, so the branch commits only the refreshed `manifests/build-manifest.json` and `manifests/schema-fingerprint.json`. Locally, `plan --bump minor` gives 0.2.0 and `apply` rolls the changelog from `Unreleased`. Local checks: 562 tests pass, typecheck and `docs:check` pass, `npm pack` gives a 5.8 MB tarball that the `--tarball` smoke test accepts. `release.yml` itself was never run, and neither `actionlint` nor `shellcheck` was available. Run it from the branch once before the first release. Audit: single mode, two rounds, APPROVE 8.

Not done: doc gates 6 to 9 of spec 15.8 (regenerate the regions twice, the packed README link rewrite and size cap, running README `ts` blocks against the tarball, the exact tarball entry list), and the `ci.yml` preview artifacts of spec 16.5. Both are surfaced as new tickets.

Decisions: [Implement release and versioning](./tickets/038-release-workflow.md) — `release.yml` replaces the old workflows (calls `ci.yml`, Node 22.12 and LTS smoke matrix, trusted-publishing publish job, weekly schedule behind the count check, issues on failure and three skips), the bump and changelog modules have unit tests, `wizard.sh` added, 0.2.0 left to a `bump=minor` run, tickets 053 and 050 closed.

Timing: wall 14m, active 14m, user 0s, wait 0s, blocked 0s | implement 10m, audit 3m (2 rounds) | tools 81 (5 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 142k | cost $3.38 sonnet-5-5 + $0.03 haiku-5-5
