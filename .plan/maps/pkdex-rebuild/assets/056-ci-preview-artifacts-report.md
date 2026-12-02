# Decision report for "Upload preview artifacts from ci.yml"

`ci.yml` now has a `preview` job that uploads `preview-tarball` and `preview-data`. This is a task ticket in auto mode, so nobody was grilled. The council ran in single-mode with the Claude seat only.

## Decisions

### 1. Where the preview data comes from

- Question. CI has no `data/`. How should the preview job get it?
- Options. Fetch fresh sources on every push, keep a source cache between CI runs, or build from the committed trimmed fixtures.
- Choice. Build from the fixtures with a new `bun run build:fixtures`. Spec 16.5 runs `ci.yml` with no network, and spec section 15 says `ci.yml` has only fixtures.
- Cost. File shapes are real, but learnsets, encounters and sprites are partial. The job summary and `docs/maintaining.md` say so.
- Made by. Main thread.

### 2. How the two workflows share the recipe

- Question. Spec 16.5 asks for one script or composite action. Which?
- Options. A composite action, or a script command.
- Choice. `bun run release artifacts` compiles, packs the tarball, zips `data/`, writes the SHA-256 file and reports sizes. Tests can run it locally. It replaces `release pack`, which no other caller used. `release.yml` still runs its version checks before it and the smoke test after it.
- Made by. Main thread.

### 3. Generated client files in the preview

- Question. `compile` rewrites `src/generated/` from `data/`. The first local run on fixture data removed 321 lines of encounter unions.
- Options. Compile the committed files, or widen the fixtures until they cover every encounter method and condition.
- Choice. `--keep-generated` compiles the committed files. `release.yml` does not pass it, so a release still regenerates from fresh data.
- Cost. A source change that adds an encounter method shows in the preview data's records but not in the preview's types.
- Made by. Main thread.

### 4. Smoke test in the preview job

- Choice. The preview job does not run it. Spec 16.5 puts doc gates 6 to 9 in the `release.yml` build job. I ran it once by hand on a local preview tarball and it passed.
- Made by. Main thread.

### 5. When the job runs and what it keeps

- Choice. The job runs only for `push` and `pull_request`. `release.yml` calls `ci.yml` on a dispatch or a schedule, so a release skips it. Artifacts are kept for 14 days because the repo is private and storage counts against a quota.
- The preview keeps the version in `package.json`, so the tarball name looks like a release name. The artifact names carry `preview`. No `next` channel or preview version was added.
- Made by. Main thread.

### 6. Protecting a local build

- Choice. `build:fixtures` refuses to run when `data/` exists unless given `--force`. It uses a temporary source cache and writes its manifests under `.cache/preview/`, so the committed `manifests/` and the real cache stay as they were.
- Made by. Main thread.

### 7. Fixture loader location

- Choice. `fixtureSources.ts` moved from `tests/gate/` to `scripts/pipeline/`, because a script now uses it too.
- Made by. Main thread.

## Audit

Round 1, Claude seat: APPROVE, score 8, no blocking problem. Three minor problems were declined.

- The new test calls `unzip` without a skip guard. Declined because GitHub's Ubuntu runners ship it, and the test already skips where `zip` is missing.
- The workflow test needs a Bun with `Bun.YAML`. Declined because `tests/release/gates.test.ts` already uses it.
- The job would run inside a release if `release.yml` ever gained a `push` trigger. Declined because it has no such trigger.

## Verification

- `CI=true bun test tests`: 578 pass, 10 skip for lack of `data/`, 0 fail.
- `bun run typecheck`, `bun run release fingerprint --check` and `bun run docs:check` pass.
- The fixture build wrote 10,963 files. The recipe produced a 2.0 MB tarball, a 4.6 MB zip and a checksum that `sha256sum -c` accepts. `src/generated/`, `manifests/` and `api/` did not change.
- This machine has no `zip`, so those runs used a small Python stand-in on `PATH`. The real `zip` has not run against the new code yet.

## What the batch CI run should show

- The `preview` job passes and the run lists the artifacts `preview-tarball` (one `.tgz`) and `preview-data` (the `.zip` and its `.sha256`).
- The job summary shows the package sizes and the partial-data note.
- In the `test` job, the pack recipe test in `tests/release/artifacts.test.ts` runs instead of skipping.
- `release.yml` was not run and nothing was published.
