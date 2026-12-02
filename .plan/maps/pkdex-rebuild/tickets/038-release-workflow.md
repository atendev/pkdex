---
type: task
blocked_by: [037-public-docs, 053-ci-node-matrix]
claimed_by:
claimed_at:
assets: []
---

# Implement release and versioning

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 16 and 17 (workflows). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Replace `rebuild-data.yml` and `publish.yml` with `release.yml` (check, build, publish via trusted publishing with provenance), the computed bump rule and changelog baseline, `dataVersion` equal to the package version, the weekly source-change schedule behind a count check, and the pack smoke test. Remove the `NPM_TOKEN` secret references. Do NOT publish. Prepare the `0.2.0` bump as a PR-ready state only, and write a `wizard.sh` for the human npm trusted-publishing setup.

Done: `release.yml` passes a dry run (no publish), the bump computation has unit tests, and the wizard script exists. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.
