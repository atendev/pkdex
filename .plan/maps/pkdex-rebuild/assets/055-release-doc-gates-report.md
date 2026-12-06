# 055 Implement release doc gates 6 to 9: decision report

Doc gates 6 to 9 of spec 15.8 now run in the `release.yml` build job, and each fails it when broken. `release.yml` was never run and nothing was published.

## Decisions

All of these were made by the implementer. This is a task ticket, so there was no grilling round. The one audit round (single mode) approved them with a score of 8.

| Question | Options | Choice and reason |
|---|---|---|
| How does gate 6 prove a second run changes nothing? | Run the command twice in the workflow and diff; check inside the generator | Inside the generator. `regenerateRegions` in `scripts/docs/regions.ts` writes, writes again, fails if the second write changed a file, and checks the markers before and after. `bun run docs:regions` uses it, so local runs get the same check. |
| Where does gate 6 sit in the build job? | After the tests; before them | Before the tests, so the tests see the docs the release commit will hold. The release commit now adds `README.md` and `docs/limitations.md`. |
| How are packed README links rewritten (spec 15.6)? | Commit the rewritten README; rewrite only while packing | Rewrite only while packing. `bun run release pack` changes `README.md` in place, runs `npm pack` and restores the source, so the release commit keeps relative links. A link that leaves the repository fails the pack. |
| Which URL do images get? | `blob/` as spec 15.6 says; a raw-content URL | `blob/`, because the spec says so and this ticket does not reopen decisions. The README has no images today. If one is added, check that it renders on npm, since a `blob/` URL serves a GitHub page. |
| Where do gates 7 to 9 run? | A separate build step; inside `scripts/smoke-pack.ts` | Inside the smoke test, as spec 15.8 puts gates 8 and 9 there. The Node 22.12 and LTS smoke matrix therefore runs them too. |
| How is Markdown parsed? | A parser dependency; a small module with no imports | `scripts/docs/markdown.ts`, with no imports, because the smoke matrix runs without `bun install`. A test walks the smoke test's imports and fails on any non-`node:` package. `check.ts` now uses the same `ts` block finder. |
| How do README `ts` blocks run (gate 8)? | Run them under Bun; join them into one script; transpile each and run it under Node | `Bun.Transpiler`, then one Node process per block in the project where the tarball is installed. Node is the runtime the package targets, and separate processes keep blocks independent. |
| What if no block is runnable? | Pass; fail | Fail. A parser fault or a blanket `<!-- no-run -->` would otherwise pass the gate silently. |
| How is "every type's `index.json`" defined (gate 9)? | Read it from the build output; a fixed list | A fixed list, `INDEXED_TYPES`. A missing index then fails instead of shrinking the expectation. `tests/client/pack.test.ts` asserts the list equals the index files in the real tarball. |
| Should the docs mention the gates? | No change; short notes | Short notes in `docs/maintaining.md` and `CONTRIBUTING.md`, and one `Unreleased` line in `CHANGELOG.md` for the tag links in the npm README. |

## Left alone

- `tests/docs/regions.test.ts` already fails `ci.yml` on a stale region, which is stricter than spec 15.5 (markers only).
- The region generator reads `tables/` and `exceptions/`, not `data/`. Gate 6 therefore catches stale or unstable regions against those files. This ticket did not change what the regions are built from.

## Audit

Council, single mode (haiku), round 1 of 5: APPROVE, Claude 8, Gemini n/a, GPT n/a.

| Problem | Severity | Outcome |
|---|---|---|
| The diff did not show that the `docs:regions` and `release` package scripts exist | minor | Rebutted. They are at `package.json` lines 38 and 41, and `bun run release pack` and `bun run docs:regions` both ran locally. The seat's approval stood, so no second round ran. |

Declined minor problems: none.

## Verification

Local, with data built offline from a copy of the main checkout's source cache:

- `PKDEX_REQUIRE_DATA=1 bun test tests`: 584 pass, 0 fail.
- `bun run typecheck` and `bun run docs:check` pass.
- `bun run compile`, `bun run release pack` and `bun scripts/smoke-pack.ts --tarball release-out/pkdex-0.1.11.tgz` printed `ok 0.1.11 scarlet-violet`.
- `bun run docs:regions` reported no change.

CI was skipped on instruction. The master runs it on the merged batch.

## Skipped gates

The master's instructions replaced the wayfinder-runner commit question and CI steps. This thread commits without asking, never merges and never starts a run.
