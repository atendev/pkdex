---
type: task
blocked_by: [037-public-docs, 053-ci-node-matrix]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T16:00:00Z
assets: []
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
- [ ] 5. `wizard.sh` for npm trusted-publishing setup
- [ ] 6. Local dry run, audit, decision report

## Handoff

Branch `t3/release-workflow`. Audit round: 0 (no council run yet). Item 1 done and committed; items 2-6 left.

**Done (item 1).** `scripts/release/{semver,changelog,diff,bump,signals,io}.ts` plus `scripts/release.ts` (`bun run release <check|lag|skip-streak|fingerprint [--check]|plan|apply|snapshot>`). Tests in `tests/release/` (46 pass). Committed `manifests/schema-fingerprint.json` and `manifests/ids.json` (`{ids, renames}`); `api/pkdex.d.ts` regenerated. `release-out/` is gitignored. Typecheck was green after the test typing fix. `plan --bump minor --dry-run` with no baseline gives 0.2.0. `plan --baseline HEAD` shows the Breaking (schema) guard firing (expected; first release has no baseline). Tracked `manifests/build-manifest.json` is stale vs the current build (adds `location-areas/index.json`), pre-existing; the release commit refreshes it.

**Workflow design for item 2** (build job order): `bun run release lag` (skip build if lag) → `bun run build` → `release plan --bump $in [--scheduled] --baseline $in` (outputs release/version/stop) → `release apply` → `bun run build --offline` (so meta.json dataVersion = new version) → `bun test` with `PKDEX_REQUIRE_DATA=1`, typecheck → `release snapshot` → compile, `npm pack`, smoke → size caps (build already enforces 13.6) → commit (git config bot) and `git bundle create release.bundle <base>..HEAD` → upload tarball, `pkdex-data-vX.zip` + `.sha256`, `release-out/changes.json`, `release-out/release-notes.md`, bundle. Smoke matrix job (Node 22.12 + lts) needs `scripts/smoke-pack.ts` to accept `--tarball <path>` (today it packs itself). Publish job: environment `release`, `id-token: write, contents: write`, runs no build code; `git fetch release.bundle`, atomic push of main + annotated tag, `npm publish <tarball>` (Node >=22.14, npm >=11.5.1), `gh release create` with zip, checksum, changes.json, `actions/attest-build-provenance`; each step skips if tag, npm version or release exists. Make `ci.yml` callable (`workflow_call`) and call it from release.yml; add `bun run release fingerprint --check` to ci.yml. Issue job: failed scheduled run opens an issue; `lag-skipped` job plus `release skip-streak` (stdin JSON of past runs) opens one on the third skip. Cron weekly. Delete `rebuild-data.yml`, `publish.yml`.

**Left:** items 2-6 (see Checklist), 0.2.0 bump prep (package.json version, CHANGELOG roll via `apply`, `src/generated/version.ts` via `bun run generate`, PR-ready, no tag/publish), `wizard.sh` (wizard skill; docs/maintaining.md already describes the human steps), local dry run, council single-mode audit, decision report `assets/038-release-workflow-report.md` (unslop), Timing close, ticket Answer closing 053 (050 tarball size: leave open or print size in step summary). Remove this section in the resolution commit.

**Read first:** scripts/release.ts, scripts/release/bump.ts, docs/maintaining.md, .github/workflows/ci.yml, scripts/smoke-pack.ts. Source cache `.cache/sources` already copied. After builds run `git checkout -- manifests`.
