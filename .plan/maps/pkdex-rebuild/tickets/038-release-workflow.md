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
- [ ] 2. `release.yml` (check, build, publish; trusted publishing, provenance, no `NPM_TOKEN`; pack smoke; Node 22.12 + LTS matrix; `PKDEX_REQUIRE_DATA=1`); `ci.yml` becomes callable; delete `rebuild-data.yml` and `publish.yml`
- [ ] 3. Weekly schedule behind the count check, failure and three-skip issues
- [ ] 4. `0.2.0` bump prepared PR-ready (no publish, no tag)
- [ ] 5. `wizard.sh` for npm trusted-publishing setup
- [ ] 6. Local dry run, audit, decision report
