---
type: task
blocked_by: [013-assemble-the-spec]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Prepare the release checklist

## Question

Fix the three open problems from the last map on their own commits: the encounter coverage table omits 11 games, the changelog says `renames.json` maps old IDs but it is empty, and `release.yml` publishes with provenance from a private repo. Do not run `release.yml` or publish. Read [spec.md](../spec.md) section 12.6.

## Handoff

Branch `t3/release-checklist-auto-mode`, last work commit `efa104c`, base `f9cafdf`. Local only, nothing pushed. Handed off at 145k context, before a council round that would not fit.

Done, one commit each:
- `862f3b4` coverage table: 11 zero-row games curated `none`, plus a build error for an unlisted zero-row version (new check beyond rebuild spec 10.4).
- `e2fdc81` CHANGELOG and README: `renames.json` is empty, no 0.1.x ID is mapped.
- `efa104c` release.yml: dropped `--provenance`; zip attestation only when `gh api` says the repo is public; maintaining.md, wizard.sh, new tests/release/workflow.test.ts.

Checks: typecheck and `docs:check` pass. `bun test tests` 583 pass, 1 flaky fail: tests/pipeline/build.test.ts "second run is byte-identical" reads `readdir` unsorted (file unchanged from base; 8/8 passes with a temporary `.sort()`, reverted).

Evidence: npm trusted-publishers docs say private repos get no provenance. actions/attest-build-provenance README says private repos need Enterprise Cloud. Repo is private, user-owned. What `--provenance` does from private, and whether the `release` environment works there, are unverified.

Left, in order:
1. Council audit round 1 (no round used yet). Diff: `git diff f9cafdf efa104c`.
2. Decision report `assets/035-release-checklist-report.md`, `## Answer`, remove this section, timing close.
3. Push and PR against `wayfinder/all-generations-master`. Push was rejected: the OAuth token lacks `workflow` scope for release.yml. The user must grant it (`gh auth refresh -h github.com -s workflow`). The master's push of the merge needs it too.

Surface on DONE:
- Build the curated renames file (task): layout.ts writes `{}` and no file exists, though CONTRIBUTING.md asks for an entry.
- Fix the readdir-order flake (task).
