# Refetch the cached sprite list: decisions

All made by the implementing agent. The first two build rows describe the first attempt; the final run used a normal `bun run build` after tickets 038 and 040 were merged.

| Question | Options | Choice |
| --- | --- | --- |
| Where to refetch | this worktree only; also the main checkout | Both. The worktree is temporary, so the main checkout's list was replaced with the refetched file. |
| How to build while six golden records fail (ticket 038) | wait; rewrite the records locally | Rewrote them locally to get `data/`, then restored them. |
| The pack test still fails (ticket 040) | fix here; leave to 040 | Left to 040, so this ticket now waits on 038 and 040. The council called the unmet done condition blocking. |
| `manifests/` | update now; leave to ticket 034 | Left to 034. |

## Audit

Round 1: claude (opus) DISAPPROVE 6. Blocking: the whole test run did not pass. The GPT seat did not spawn and Gemini had no quota. Minor: no log for the pack test claim, fixed then.

Fix: waited for tickets 038 and 040, merged them, then built and tested again. Logs in the worktree: `.cache/build-037b.log`, `.cache/test-037b.log`.

Round 2: claude (opus) APPROVE 9, no problems. gpt (Copilot default model) APPROVE 8. Its one minor point, that this report file is missing, is wrong: the file is tracked at `.plan/maps/restore-omitted-data-build/assets/037-sprite-list-cache-report.md`.
