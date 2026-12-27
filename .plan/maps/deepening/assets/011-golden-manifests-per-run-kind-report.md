# Decision report: Keep fixture golden runs out of the real golden manifests

## Reproduction
The committed `manifests/` were copied into `.cache/golden/manifests`, then `bun run golden --write --fixtures` was run on the old code. It exited 1 with 43 `shrink` errors and one `build` error. The same seeded state passes with the fix. A real run was not executed, because it needs the network. The committed manifest stands in for what it writes.

## Decisions
| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Where do fixture manifests go? | `.cache/golden/fixture-manifests`; a temporary folder; `--allow-shrink` | `.cache/golden/fixture-manifests`, so fixture runs are still shrink-checked against each other. A `--manifests` flag still overrides it. | implementer |
| Also split the build output, `.cache/golden/data`? | split; leave | Leave it. The ticket asks only about manifests. | implementer |
| How does the test run the build? | symlinked temporary root; copy of the repo; mocked build | Copy of the repo with `node_modules` linked. With a symlinked root the scripts and the root differ, and every exception reads as stale. The test adds about 25s and fails on the old code. | implementer |
| Change the `--allow-shrink` in `docs/maintaining.md` (wild level pin step)? | remove; leave | Leave it. It may have worked around this bug, but that was not shown. | implementer |

## Audit
Round 1, single mode (haiku): Gemini weekly quota is used up and Copilot has 17 credits. Claude seat APPROVE, 8.

Declined: the reproduction did not execute a real run (reason above).

## Checks
Typecheck passes. `bun test tests`: 1757 pass, 0 fail. The schema fingerprint is current. `docs:check` passes after building `dist`. `api-report` is unchanged.
