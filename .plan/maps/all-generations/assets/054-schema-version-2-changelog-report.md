# Decision report: 054 schemaVersion 2 with the Breaking (schema) changelog heading

Branch `t3/schema-version-2-changelog`. Auto mode, child of wayfinder-master. Commit gate: commit only, no merge (the master merges). CI skipped by the master's brief. Audit: full three-seat council (claude haiku, gemini-4-neon, gpt via Copilot), results below.

## What shipped

- `scripts/pipeline/build.ts`: `SCHEMA_VERSION = 2`. The doc comment on the `release` option no longer states a number.
- `src/generated/version.ts`: `SCHEMA_VERSION = 2`.
- `manifests/schema-fingerprint.json` (`bun run release fingerprint`) and `api/pkdex.d.ts` (`bun run api-report`) regenerated: only the `schemaVersion` line and the `SCHEMA_VERSION` declaration changed. No record shape moved, so `release fingerprint --check` passes.
- `CHANGELOG.md`, under the existing `### Breaking (schema)` of Unreleased: three bullets. The `schemaVersion` move and what it does to clients (old client rejects, no history flag in `meta.json`); `history` on forme, species, move, ability, item and type files with the `{ missing, note }` marker; `presence/{versionGroup}.json` and `lastGeneration` on `???`.
- `README.md`: the custom data source example returned `schemaVersion: 1`, which the client now rejects; it returns 2.
- `tests/release/schemaVersion.test.ts`: the build, generated client, fingerprint and API report agree on 2; Unreleased declares Breaking (schema) and names the move; against a schemaVersion 1 baseline the bump rule has no errors and picks `0.2.0` from `0.1.11`.

## Findings that shaped the work

- The Unreleased section already had a `Breaking (schema)` heading from the earlier rename work, so the release gate (`changelog has a Breaking (schema) heading but schemaVersion did not go up`) would have failed at the next release with `SCHEMA_VERSION` at 1. That is the gap this ticket closes.
- Nothing else reads a hard-coded 1: `tests/pipeline/layout.test.ts` passes its own `meta.schemaVersion: 1` to a layout test and does not depend on the constant. `tests/client/*` import the constant.
- `docs/schema/meta.md` and `bun run docs:schema` need no change (field description only).
- The package version bump is not done here. Spec 10.3 says the package takes the next 0.x minor; `decideBump` does that at release time when `schemaVersionChanged` is true.

## Decisions

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | Where does the constant live | Edit each copy; one source | Build owns it (`scripts/pipeline/build.ts`); the generated client file and fingerprint follow | main thread |
| 2 | Regenerate `version.ts` | `bun run generate` (needs a built `data/` folder and rewrites `encounters.ts`); edit the one line to match the generator template | Edit the one line, identical to what the generator writes at `generate-client.ts:50` | main thread |
| 3 | Bump `package.json` | Bump now; leave to release tooling | Leave: spec 10.3 and `decideBump` own it | main thread |
| 4 | Changelog scope | One line; one bullet per shipped shape change | Three bullets covering what the shipped record types and layout hold (history, markers, presence, `lastGeneration`). Mechanics, coverage fields and rename bullets already existed | main thread |
| 5 | Tests | None; pin in the release tests | New test file pinning agreement, the heading and the bump decision | main thread |
| 6 | README example | Leave; update | Update, since a client would reject a `schemaVersion: 1` source | main thread |

## Checks

`bunx tsc --noEmit` clean. `bun test tests`: 914 pass, 11 skip, 0 fail. `bun run release fingerprint --check` current. `bun run docs:schema`: no diff. `bun run build:fixtures` not run: no record shape changed and the fixture tests pass.

## Audit

Round 1, all three seats APPROVE: claude 8, gemini 8, gpt 9. No blocking problems, no seat skipped, no retry needed.

Minor problems, all four fixed or rebutted (none declined):

- claude: the bump test name said "baseline" but passes hand-built signals. Fixed: renamed to say what it checks.
- claude: other docs may still show `schemaVersion` 1. Rebutted: `grep` over README, CONTRIBUTING, docs, src, scripts and api finds no remaining `schemaVersion 1` or `"schemaVersion": 1`.
- gemini: asserting `breakingDeclared(changelog)` on Unreleased fails once a release rolls it into a version heading. Fixed: the test now finds the schemaVersion bullet anywhere and checks a `### Breaking (schema)` heading precedes it.
- gemini: `changelogBreakingApi: true` and a breaking fingerprint masked the schema signals. Fixed: the bump test passes only `schemaVersionChanged` and `changelogBreakingSchema`.

The test-only fixes were re-run (4 pass) and `tsc` is clean. Declined minor problems: 0.
