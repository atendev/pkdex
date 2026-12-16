---
type: task
blocked_by: [138]
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T15:48:24Z
assets: [../assets/138-arceus-evyield-did-not-exist-report.md]
---

# Prove Legends: Arceus `effortYield` present from PKHeX's table

## Question

[Should Legends: Arceus `evYield` be `did-not-exist` instead of `no-source`?](./138-arceus-evyield-did-not-exist.md) found that the game still adds effort values and that PKHeX's table has a yield for all 318 game rows, yet the `legends-arceus` `effortYield` mechanic state stays `not-in-sources`. Decide whether PKHeX's table is enough to mark it present, and change the state, the reason and the docs if so.

## Answer

No. PKHeX's table is not enough to mark `legends-arceus` `effortYield` as `present`; it stays `not-in-sources`. The Let's Go table yields effort points on all 809 species rows, Meltan and Melmetal included, though Let's Go has no effort values, so a table yield shows what the file holds and not that the game uses the mechanic. A proof from the seven species new in Arceus (which no earlier row could have supplied) was built first and the council rejected it for the same reason, so the code was reverted. The mechanics reason and `docs/limitations.md` now say why, and `tests/history/pkhex.test.ts` pins the Let's Go finding. Only Bulbapedia's statement that the game adds effort values says it, and no build check reads it. Excluded: a `pkhex` mechanics source, the guards in compare and formeOverlays that `present` would have needed. Report: [148-arceus-effort-yield-present-report.md](../assets/148-arceus-effort-yield-present-report.md).

Timing: wall 17m, active 15m, user 0s, wait 2m, blocked 0s | implement 3m, audit 10m (2 rounds), record 4m | tools 63 (4 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 160k | cost $2.21 sonnet-5-5 + $0.01 haiku-5-5
