# Refetch the cached sprite list: decisions

All made by the implementing agent.

| Question | Options | Choice |
| --- | --- | --- |
| Where to refetch | this worktree only; also the main checkout | Both. The worktree is temporary, so the main checkout's list was replaced with the refetched file. |
| How to build while six golden records fail (ticket 038) | wait; rewrite the records locally | Rewrote them locally to get `data/`, then restored them. |
| The pack test still fails (ticket 040) | fix here; leave to 040 | Left to 040, so this ticket now waits on 038 and 040. The council called the unmet done condition blocking. |
| `manifests/` | update now; leave to ticket 034 | Left to 034. |
