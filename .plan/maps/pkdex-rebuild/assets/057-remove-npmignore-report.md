# 057 Remove the no-op .npmignore: decision report

## Result

I deleted `.npmignore`. The packed file list is the same without it. No other file outside `.plan/` changed.

## Evidence

The data tree and `dist/` were built first (`bun run build`, `bun run compile`). I then packed the package with the file present and again after `git rm .npmignore`, using npm 12.2.2 and bun 1.4.2.

| Packer | Entries before | Entries after | File list | Tarball |
| --- | --- | --- | --- | --- |
| `npm pack --ignore-scripts` | 11965 | 11965 | same paths, sizes and modes | byte-identical, shasum `36ee62f8` |
| `bun pm pack --ignore-scripts` | 11965 | 11965 | same paths | byte-identical |

A second check covered files that do not exist in today's build. In a throwaway package under `/tmp` with the same `files` array, I planted a match for every pattern inside `dist/` or `data/`, for example `dist/x.tsbuildinfo` and `data/tests/a.json`. npm and bun each packed 13 entries with and without the old `.npmignore`. The file filtered nothing in either case.

`git grep npmignore` outside `.plan/` found no reference before the deletion.

## Local checks after deletion

| Check | Result |
| --- | --- |
| `bun run typecheck` | passed |
| `bun run test` | 584 pass, 0 fail |

## Decisions

### Delete the file or keep it as a safety net

- Options were to delete it, or to keep it in case a stray `.tsbuildinfo` or test folder lands in `dist/` or `data/`.
- I chose to delete it. The planted-file check shows it never filtered those files, so it protected nothing. The ticket also asks for the deletion.
- Made by the main thread. Council round 1 approved.

### Which packers to compare

- Options were npm only, because `scripts/release/packed.ts` packs releases with it, or npm and bun.
- I compared both, because bun is the repo's toolchain.
- Made by the main thread. Council round 1 approved.

### Version bump and changelog entry

- Options were to add them or to leave both alone.
- I left both alone. The published tarball does not change.
- Made by the main thread. The council raised nothing on it.

### Older notes that mention the file

- Options were to edit the `.plan/` notes that mention `.npmignore`, or to leave them.
- I left them. They record the repo as it was when they were written.
- Made by the main thread.

## Audit

Single-mode council with the Claude seat on haiku. Round 1 returned APPROVE with a score of 9 and no problems. I declined nothing.

## Limits of the evidence

I did not test yarn or pnpm, or an npm version other than 12.2.2.

## Gates

This run followed the wayfinder-runner skill with the master's changes. It skipped the Jev audit, the commit question and the CI steps. `ci.yml` runs by itself on push and on pull requests, and I did not start or watch a run. The master merges and runs CI on the merged batch.
