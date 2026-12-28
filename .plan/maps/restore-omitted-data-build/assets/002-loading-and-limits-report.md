# Loading rules and size limits: decision report

## Decisions

All made by the agent while building. None reopens ticket 014.

| Question | Options | Choice |
| --- | --- | --- |
| Where the split helper sits | inside `layout.ts`; its own file | `scripts/pipeline/parts.ts`. It returns the `[path, value]` pairs, and each folder supplies its own index shape |
| What the lazy lookup is before any new folder exists | wait for the first folder; a shared reader now | `splitFolder` in `src/parts.ts`, with `index` and `get`. It is not exported from the package. A missing folder has no rows |
| Where the tarball limit is checked | the smoke test; the shared pack recipe | `buildArtifacts`, so `ci.yml` and `release.yml` both check the real pack |
| How the file-read test proves "no new folder" | list the new folders; assert the exact reads | exact reads, which also catches a folder nobody listed |
| Which bundle the browser test builds | the built `dist/`; the source entry | `src/index.ts`, so the test needs no build |

## Audit

Council round 1. Claude (`claude-opus-5-6`) APPROVE 8. Gemini (`gemini-4-neon`) APPROVE 8. GPT skipped: Copilot credits 17 <= 20.

| Problem | Seat | Kind | Outcome |
| --- | --- | --- | --- |
| `splitFolder` threw a raw `TypeError` on a file that is not a list | gemini | minor | fixed: it throws `bad-data`, as `core.index` does |
| `docs/maintaining.md` did not mention the tarball limits | claude | minor | fixed |
| No test shows `buildArtifacts` calls the size check | claude | minor | declined: testing it means compiling and packing a build over 12 MB; the decision itself is tested and the wiring is three lines |

## Not checked

The tarball limit was not run against a real full pack, because `data/` is not built here. The pack test is one of the skipped tests.
