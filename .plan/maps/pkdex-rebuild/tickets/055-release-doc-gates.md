---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: [../assets/055-release-doc-gates-report.md]
---


# Implement release doc gates 6 to 9

## Question

Surfaced by [Implement release and versioning](./038-release-workflow.md). Doc gates 6 to 9 of spec 15.8 are not in the `release.yml` build job: data-derived regions regenerated twice with no change, the packed README link and 60,000-byte checks, running the README `ts` blocks against the tarball, and the exact tarball entry list. Implement them. Do not reopen decisions, and never run `release.yml` or publish.

Done: all four gates fail the build job when broken, each has a test, and tests, `tsc` and `docs:check` stay green.

## Answer

Doc gates 6 to 9 of spec 15.8 now run in the `release.yml` build job. `release.yml` was never run and nothing was published.

- Gate 6: a new step runs `bun run docs:regions` before the release tests. It writes the regions twice, fails if the second write changes a file, and checks the markers. The release commit now adds `README.md` and `docs/limitations.md`.
- Gates 7 to 9: `bun run release pack` points the packed README's relative links at the release tag and restores the source. `scripts/smoke-pack.ts` then checks the tarball's entries and indexes (gate 9), rejects a relative link or a README over 60,000 bytes (gate 7), and runs each README `ts` block under Node unless marked `<!-- no-run -->` (gate 8). The Node smoke matrix runs gates 7 to 9 too.

Reason for the shape: the smoke matrix runs without `bun install`, so the gate code imports only builtins, including a small Markdown parser in `scripts/docs/markdown.ts`. Excluded: a parser dependency, committing the rewritten README, and changing what the regions are built from.

Checks: 584 tests pass with `PKDEX_REQUIRE_DATA=1`, and `tsc` and `docs:check` pass. Each gate has a test in `tests/release/gates.test.ts`. Audit: single mode, one round, APPROVE 8. Details in [the decision report](../assets/055-release-doc-gates-report.md).

Decisions: [Implement release doc gates 6 to 9](./tickets/055-release-doc-gates.md) — the build job regenerates the doc regions twice and fails on a change, `release pack` ships tag-pinned README links, and the smoke test (build job and Node matrix) checks README links and size, runs the README `ts` blocks and checks the tarball entry list.

Timing: wall 8m, active 7m, user 0s, wait 0s, blocked 0s | setup 7m | tools 56 (2 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 152k | cost $2.05 sonnet-5-5 + $0.01 haiku-5-5
