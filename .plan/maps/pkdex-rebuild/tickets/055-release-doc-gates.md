---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---


# Implement release doc gates 6 to 9

## Question

Surfaced by [Implement release and versioning](./038-release-workflow.md). Doc gates 6 to 9 of spec 15.8 are not in the `release.yml` build job: data-derived regions regenerated twice with no change, the packed README link and 60,000-byte checks, running the README `ts` blocks against the tarball, and the exact tarball entry list. Implement them. Do not reopen decisions, and never run `release.yml` or publish.

Done: all four gates fail the build job when broken, each has a test, and tests, `tsc` and `docs:check` stay green.

## Handoff

Branch `t3/f31b54a0`, work in `3417a0d` (wip, not pushed, no PR).

**Done.** Gates 6 to 9 implemented and wired into `release.yml`. 584 tests pass with `PKDEX_REQUIRE_DATA=1`, `tsc` and `docs:check` green.
- Gate 6: `regenerateRegions` in `scripts/docs/regions.ts` (default `bun run docs:regions`), new build step before the release tests, release commit adds `README.md` and `docs/limitations.md`.
- Gates 7 to 9: `scripts/release/packed.ts`, run by `scripts/smoke-pack.ts`. New `bun run release pack` rewrites README links to the tag in place and restores the source.
- `scripts/docs/markdown.ts`: dependency-free fence and link parser (the smoke matrix has no `bun install`).
- Tests: `tests/release/gates.test.ts`, one assertion in `tests/client/pack.test.ts`.

**Left, in order.**
1. Consider a line in `docs/maintaining.md` (line 7), `CONTRIBUTING.md` (line 81) and `CHANGELOG.md` Unreleased.
2. Council audit, single-mode. No rounds used.
3. Report to `assets/055-release-doc-gates-report.md`, unslop.
4. `wf-time.py close`, `## Answer`, delete this section, commit, push, PR against `wayfinder/pkdex-rebuild-master` (origin copy was one commit behind local), link it.

**Decisions for the report (implementer).** Packed gates also run in the Node smoke matrix. README blocks are transpiled with `Bun.Transpiler` and run under Node, one process each. Zero runnable blocks fails. Images get `blob/` URLs as spec 15.6 says (README has none). `tests/docs/regions.test.ts` already checks region freshness in CI, stricter than spec 15.5, left alone.

**Local data.** `.cache/sources` copied from the main checkout, then `bun run build --offline`; manifests unchanged.

**Read first.** `scripts/release/packed.ts`, `tests/release/gates.test.ts`, spec 15.6 and 15.8.

**Audit rounds:** 0.
