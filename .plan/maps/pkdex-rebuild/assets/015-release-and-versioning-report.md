# Release and versioning policy: decision report

Ticket: [Release and versioning policy](../tickets/015-release-and-versioning.md). Ran in auto mode as a wayfinder-master child. The main thread wrote the questions and recommendations, a `sonnet` grilling subagent made the decisions over two rounds, and a single-mode council (Claude seat on `haiku`) audited the result. Full question text and options: [015-release-and-versioning-grilling.md](./015-release-and-versioning-grilling.md). Publishing facts: [015-npm-trusted-publishing.md](./015-npm-trusted-publishing.md), from one `sonnet` research subagent.

The runner's own gates applied, because the repo defines no ticket loop. The parent ran the Jev audit. The step 5 commit question was skipped on the master's instruction (commit every time), and CI steps 6 and 7 were skipped because the repo has no test CI and the master runs CI on the merged batch.

## Decisions

Each line gives the question, the options, the choice and who decided.

1. **Version fields.** Options: integer `schemaVersion` with `dataVersion` = package version (A); `major.minor` schema plus a snapshot-date `dataVersion` (B); no `dataVersion` (C). Chose A. The grilling subagent accepted it and added that `meta.json` is written after the bump and ignored by the no-change check.
2. **Semver rule.** Options: in 0.x breaking bumps minor and everything else patch, then standard semver from 1.0 (A); every 0.x release a minor (B); a separate data counter (C). Chose A. The subagent folded ID removals into the same rule.
3. **ID removals and renames.** Options: breaking, with a hand-curated renames table before 1.0 (A); a patch (B); breaking with no table (C). Chose A. The subagent added that a rename counts as a removal until a table entry exists.
4. **How the bump is chosen.** Options: computed from mechanical signals with a manual override (A); a human every time (B); changesets (C). Chose A, changed by the subagent so that the API report is committed and read from the baseline tag, a missing baseline path forces a minor, and `major` is accepted only by hand.
5. **Changelog.** Options: Keep a Changelog with hand-written `Unreleased` plus a generated Data part and `changes.json` (A); conventional commits (B); changesets (C). Chose A.
6. **Baseline.** Options: manifests in the tagged release commit (A); the previous npm tarball (B); workflow artifacts (C). Chose A, changed by the subagent to use the highest semver tag holding a build manifest, a `baseline` override, and committed ID lists per type.
7. **Workflow shape.** Options: `ci.yml` plus a `release.yml` with separate build and publish jobs (A); one job (B); a tag-triggered publish with a PAT (C). Chose A. The subagent added the `release` environment, the non-fast-forward rule and a shared build recipe.
8. **Rebuild triggers.** Options: dispatch plus a weekly schedule gated on source signals (A); an unconditional weekly release (B); manual only (C). Chose A, changed by the subagent so that the source manifest also records the PokeAPI `meta` hash, `deploy_date` and sprite commit, and the age gate needed a fix (see 16).
9. **Publish auth.** Options: npm trusted publishing with automatic provenance (A); a granular token with `--provenance` (B); `bun publish` with a token (C). Chose A. The bootstrap was reworked twice during the audit and ended as a hand-published placeholder followed by an OIDC `0.2.0`.
10. **Starting version.** Options: `0.2.0` (A); `1.0.0` (B); `0.1.12` (C). Chose A. The subagent noted that the first run needs `bump=minor`.
11. **Bad releases.** Options: fix forward plus `npm deprecate` (A); unpublish within 72 hours (B). Chose A. The subagent added moving `latest` back with `npm dist-tag` when no fix is ready.
12. **Distribution hand-ons.** Options: no Pages, no split, docs pin exact CDN versions (A); Pages now (B). Chose A.
13. **Keeping `schemaVersion` honest.** Options: a committed schema fingerprint checked against the baseline (A); review only (B). Chose A. The subagent added a CI freshness check on the fingerprint.
14. **API signal.** Options: an API report diff plus a changelog heading (A); the heading only (B). Chose A.
15. **Where the release commit goes.** Options: pushed to `main` (A); kept only on the tag (B). Chose A.
16. **GraphQL lag and scheduled publishing.** Options: a REST/GraphQL count check that skips the run (A); a 4-day age gate capped at 14 days (B); draft releases (C). Chose A, changed by the subagent so that the check must pass at the baseline, three skips in a row open an issue, `force` bypasses it, and equal counts are only a proxy. The main thread set the skip limit to 3.
17. **Schedule keep-alive.** Options: accept GitHub's 60-day disable (A); keep-alive commits (B). Chose A.
18. **Pre-releases.** Options: none, using CI artifacts as previews (A); a `next` channel (B). Chose A.

## Audit

Council in single mode (Claude seat only). The Gemini and GPT seats did not run.

- **Round 1: DISAPPROVE, 7.**
  - Blocking: `schemaVersion` was supposed to cover field-meaning changes, but nothing enforced it. Fixed by splitting the changelog heading into `### Breaking (schema)`, which fails the release unless `schemaVersion` went up, and `### Breaking (API)`.
  - Minor: the bootstrap steps pushed a tag before the version existed on npm, which contradicted Q9. Fixed with a temporary required-reviewer rule on the `release` environment, so the publish job waits while the maintainer publishes the built tarball by hand.
- **Round 2: DISAPPROVE, 7.** Both round 1 problems were resolved.
  - Blocking: npm expires a trusted-publisher config that has no successful OIDC publish within 2 days, and the round 1 bootstrap never did one (its npm step skipped). Fixed so that the maintainer publishes a deprecated placeholder `0.2.0-bootstrap.0` by hand only to create the package, registers the publisher, then runs `release.yml` with `bump=minor` within 2 days, so `0.2.0` is the first OIDC publish. If that run misses the window, the expired config is deleted and registered again.
- **Round 3: APPROVE, 8.** The round 2 problem was resolved.
  - Minor: the claim "no git tag ever points at a version missing from npm" was overstated, because the publish job pushes before it publishes. Fixed. The Answer now says that a failed npm step leaves the tag ahead of npm until "Re-run failed jobs" finishes the publish from the same tarball.

Result: `COUNCIL APPROVE | round 3 single-mode (haiku) | claude 8 | gemini skipped | gpt skipped`.

Minor problems declined: none.

## Assumptions about parallel tickets

- Client API contract. It adopts a committed, diffable API report. If it doesn't, the `### Breaking (API)` heading is the only API signal.
- Field inventory. It produces a machine-readable field list per entity type for the fingerprint. If it doesn't, the fingerprint is derived from the TypeScript record types.
