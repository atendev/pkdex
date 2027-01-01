# Decision report: the release tests a real build would fail

## Decisions

All made by the implementing agent.

| Question | Options | Choice |
| --- | --- | --- |
| The full build failed on `xerneas/neutral` sharing `dream-world/716.svg` with its forme (from ticket 036, fixture build only) | leave it to a new ticket; fix here | Fixed here: no built data, and so no release, without it |
| Which mode does that picture belong to? | forme (Active); Neutral appearance | The forme. The art was rendered and has Active Mode's rainbow horns |
| Where does the fix live? | a Xerneas special case; the default-look rule | The rule: an appearance drops a picture its forme took from the `pokemon` row because the default look has none |
| The stale sprite list test | change the test; refetch | No change. It passes with a freshly fetched list |
| `manifests/` written by the build | commit; restore | Restored. Ticket 034 owns them |

## Checks

- Build: `bun run build --refresh sprites`, then `--offline` after the fix, on caches copied from the main checkout and the ticket 037 worktree. 0 errors. It was not a from-empty fetch of every source.
- Full suite with `PKDEX_REQUIRE_DATA=1`: 2281 pass, 2 skip, 1 fail (the pack test, before the `INDEXED_TYPES` change).
- After the change: `tests/client/pack.test.ts` and `tests/release` give 101 pass, 1 skip, 0 fail.
- `bun run typecheck` and `bun run docs:check` pass.

## Audit

Council, approved in round 1. `claude` (claude-opus-5-6) approved, 9, no problems. `gemini` was skipped (Gemini weekly quota used up). `gpt` was skipped: GitHub Copilot does not offer `gpt-6.1-sol`, only a `default` model.
